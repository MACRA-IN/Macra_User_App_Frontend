/**
 * One-tap online checkout from Review Order: "Proceed to Pay" creates the order, opens the Razorpay gateway
 * (UPI, cards, netbanking and wallets are chosen inside the gateway), and confirms the order only after the
 * server verifies the payment.
 *
 * Rules (the server is authoritative):
 * - Prices, discounts, taxes and the payable amount are computed by the server, never here.
 * - The order is sent to the kitchen only after the server verifies Razorpay's signature and capture.
 * - Closing the gateway leaves no visible order: tapping Proceed to Pay again reuses the same order
 *   (same idempotency key) and reopens the gateway. An unpaid attempt expires on the server after 15 minutes
 *   and is hidden from Your Orders.
 */
import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useRouter } from 'expo-router';
import useCartStore from '../store/useCartStore';
import orderRepository from '../repositories/orderRepository';
import paymentService from '../services/api/paymentService';
import { isKitchenClosedError, kitchenClosedErrorMessage } from '../utils/kitchenStatus';

export function buildOnlineOrderPayload({ items, appliedCoupon, kitchenId, addressId, idempotencyKey }) {
  return {
    kitchenId: String(kitchenId),
    addressId: String(addressId),
    items: items.map((i) => ({
      productId: String(i.product?.id || i.id),
      quantity: i.quantity,
      customizations: (i.customizations || [])
        .filter((c) => c.groupId && (c.optionId || c.id))
        .map((c) => ({ groupId: String(c.groupId), optionId: String(c.optionId || c.id) })),
    })),
    appliedCoupon: appliedCoupon?.code || null,
    paymentMethod: 'Razorpay',
    idempotencyKey,
  };
}

export function checkoutErrorMessage(err) {
  if (err?.isNetworkError) {
    return 'The connection dropped before payment could start. Tap Proceed to Pay again: you will not be charged twice or get a duplicate order.';
  }
  if (isKitchenClosedError(err)) return kitchenClosedErrorMessage(err);
  switch (err?.code) {
    case 'ONLINE_PAYMENT_UNAVAILABLE':
    case 'PAYMENT_PROVIDER_UNAVAILABLE':
      return 'Online payment is not available right now. Please try again in a few minutes.';
    case 'IDEMPOTENCY_CONFLICT':
      return 'Your basket changed while the order was being placed. Please review it and try again.';
    case 'ADDRESS_OUTSIDE_SERVICE_ZONE':
      return err?.message || 'We do not deliver to this address yet. Please choose another address.';
    case 'KITCHEN_NOT_SERVICEABLE':
      return 'Your basket is from a different Macra kitchen than the one serving this address. Please update your basket or delivery address.';
    case 'ADDRESS_LOCATION_REQUIRED':
      return 'Please confirm this address on the map before paying.';
    default:
      return err?.message || 'We could not start the payment. Please try again.';
  }
}

export default function useOnlineCheckout() {
  const router = useRouter();
  const [intent, setIntent] = useState(null);
  const [starting, setStarting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState(null);
  const pendingOrder = useRef(null);
  const verifyingRef = useRef(false);

  const goToSuccess = useCallback((order) => {
    useCartStore.getState().clearCart();
    const target = {
      pathname: '/payment-success',
      params: {
        orderId: order.id,
        method: 'ONLINE',
        amount: String(order.totalAmount ?? order.total ?? ''),
        fromCheckout: '1',
      },
    };
    if (Platform.OS !== 'web' && typeof router.dismissTo === 'function') {
      try {
        router.dismissTo('/home');
        router.push(target);
        return;
      } catch (_) {}
    }
    router.replace(target);
  }, [router]);

  /** Creates (or reuses) the order and opens the gateway. */
  const start = useCallback(async ({ kitchenId, addressId }) => {
    if (starting || verifying) return;
    setError(null);
    const { items, appliedCoupon, getCheckoutKey, resetCheckoutAttempt } = useCartStore.getState();
    if (!items.length) {
      setError('Your basket is empty.');
      return;
    }
    if (!kitchenId) {
      setError('We could not find the kitchen for your address. Please re-check your delivery location.');
      return;
    }
    setStarting(true);
    try {
      // One request: the server checks the address, kitchen hours and online-payment availability itself,
      // and returns the Razorpay order in the same response.
      const attemptOrder = async () => {
        const payload = buildOnlineOrderPayload({
          items,
          appliedCoupon,
          kitchenId,
          addressId,
          idempotencyKey: `${getCheckoutKey(addressId)}-online`,
        });
        // One retry on a dropped connection; the idempotency key makes it safe.
        return orderRepository.createOrder(payload).catch((firstErr) => {
          if (!firstErr?.isNetworkError) throw firstErr;
          return orderRepository.createOrder(payload);
        });
      };

      let res = await attemptOrder();
      let order = res?.order;
      if (!order?.id) throw { message: 'The server did not return your order. Please try again.' };
      if (order.paymentStatus === 'CAPTURED') {
        goToSuccess(order);
        return;
      }
      // If the cached idempotency key points to a dead attempt (e.g. PAYMENT_FAILED after a
      // transient Razorpay 502 or an expired/cancelled attempt), mint a fresh key and retry once.
      if (order.status !== 'PENDING_PAYMENT') {
        resetCheckoutAttempt?.();
        res = await attemptOrder();
        order = res?.order;
        if (!order?.id) throw { message: 'The server did not return your order. Please try again.' };
        if (order.paymentStatus === 'CAPTURED') {
          goToSuccess(order);
          return;
        }
      }
      let payIntent = res?.paymentIntent;
      if (!payIntent) {
        const fresh = await paymentService.createPaymentIntent(order.id);
        payIntent = fresh?.paymentIntent || fresh;
      }
      if (!payIntent?.orderId || !payIntent?.keyId) {
        throw { message: 'Online payment could not be started. Please try again.' };
      }
      pendingOrder.current = order;
      setIntent(payIntent);
    } catch (err) {
      if (
        err?.code === 'ORDER_NOT_PAYABLE' ||
        err?.code === 'RESERVATION_EXPIRED' ||
        err?.code === 'PAYMENT_PROVIDER_ERROR'
      ) {
        useCartStore.getState().resetCheckoutAttempt?.();
      }
      setError(checkoutErrorMessage(err));
      setStarting(false);
    }
  }, [starting, verifying, goToSuccess]);

  const onSuccess = useCallback(async (response) => {
    if (verifyingRef.current) return;
    verifyingRef.current = true;
    setIntent(null);
    setVerifying(true);
    const currentOrder = pendingOrder.current;
    try {
      const payload = {
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
      };
      let verifyRes;
      try {
        verifyRes = await paymentService.verifyPayment(payload);
      } catch (firstErr) {
        const status = firstErr?.response?.status ?? firstErr?.status;
        const isTransient = !status || status === 502 || status === 503 || status === 504;
        if (!isTransient) throw firstErr;
        // Brief retry so a momentary server blip/deploy restart never leaves a paid order stuck on pending.
        await new Promise((resolve) => setTimeout(resolve, 1200));
        verifyRes = await paymentService.verifyPayment(payload);
      }
      if (verifyRes?.pending || verifyRes?.paymentStatus === 'AUTHORIZED') {
        // Money is with the bank; the server confirms capture (webhook) in a moment.
        router.replace({ pathname: '/payment-pending', params: { orderId: currentOrder?.id || '', fromCheckout: '1' } });
        return;
      }
      if (verifyRes?.refundRequired) {
        router.replace({
          pathname: '/payment-failed',
          params: {
            orderId: currentOrder?.id || '',
            reason: 'Your order reservation expired before the payment was captured. Your money will be refunded.',
          },
        });
        return;
      }
      goToSuccess(verifyRes?.order || currentOrder);
    } catch (_) {
      if (currentOrder?.id) {
        router.replace({ pathname: '/payment-pending', params: { orderId: currentOrder.id, fromCheckout: '1' } });
        return;
      }
      setError('We received your payment but could not confirm it yet. Check Your Orders in a minute before paying again.');
    } finally {
      verifyingRef.current = false;
      setVerifying(false);
      setStarting(false);
    }
  }, [router, goToSuccess]);

  const onDismiss = useCallback(() => {
    setIntent(null);
    setStarting(false);
    setError('Payment was cancelled. Your order was not placed. Tap Proceed to Pay to try again.');
  }, []);

  const onFailure = useCallback((message) => {
    setIntent(null);
    setStarting(false);
    // If Razorpay reports the cached order is already paid or expired, clear the checkout attempt key
    // so the next tap on Proceed to Pay creates a fresh order instead of looping on the same order_id.
    if (/already paid|new order/i.test(String(message || ''))) {
      useCartStore.getState().resetCheckoutAttempt?.();
    }
    setError(message || 'Payment failed. Your order was not placed. Tap Proceed to Pay to try again.');
  }, []);

  return {
    start,
    intent,
    busy: starting || verifying,
    verifying,
    error,
    clearError: () => setError(null),
    gatewayProps: { intent, onSuccess, onDismiss, onFailure },
  };
}
