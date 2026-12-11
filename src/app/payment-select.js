/**
 * Macra Food — Payment Step (Screen 6): Cash on Delivery or online (UPI / cards / netbanking)
 *
 * Cash on Delivery is always offered. Online payment through Razorpay is offered only when the
 * server reports it can take it (GET /pricing/config -> paymentMethods.online). This screen places the order:
 * - sends only what the server needs (kitchen, saved address id, product ids, quantities,
 *   customization option ids, coupon code, payment method, idempotency key);
 * - prices, discounts, taxes and the final total are computed by the server and the
 *   amount to pay in cash is taken from the server's response, never from the cart;
 * - a retry of the same basket reuses the idempotency key, so a timeout cannot create
 *   a duplicate order;
 * - an online payment is confirmed only after the server verifies Razorpay's signature.
 */

import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Pressable, Platform } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
  PrimaryButton,
} from '../components';
import useCartStore from '../store/useCartStore';
import useCustomerStore from '../store/useCustomerStore';
import orderRepository from '../repositories/orderRepository';
import paymentService from '../services/api/paymentService';
import promotionsService from '../services/api/promotionsService';
import RazorpayCheckout from '../components/payment/RazorpayCheckout';

const isBackendAddressId = (id) => id != null && /^[1-9]\d*$/.test(String(id));

export function buildCodOrderPayload({ items, appliedCoupon, kitchenId, addressId, idempotencyKey, paymentMethod = 'COD' }) {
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
    paymentMethod: paymentMethod === 'ONLINE' ? 'Razorpay' : 'COD',
    idempotencyKey,
  };
}

function messageFor(err) {
  if (err?.isNetworkError) {
    return 'We could not confirm your order because the connection dropped. Tap Place order again: you will not be charged twice or get a duplicate order.';
  }
  switch (err?.code) {
    case 'ONLINE_PAYMENT_UNAVAILABLE':
    case 'PAYMENT_PROVIDER_UNAVAILABLE':
      return 'Online payment is not available right now. Please pay with Cash on Delivery.';
    case 'IDEMPOTENCY_CONFLICT':
      return 'Your basket changed while the order was being placed. Please review it and try again.';
    default:
      return err?.message || 'We could not place your order. Please try again.';
  }
}

export default function PaymentSelectScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const { items, appliedCoupon, cartKitchenId, getGrandTotal, getCheckoutKey, clearCart } = useCartStore();
  const { selectedAddress, assignedKitchen, customer } = useCustomerStore();

  const [method, setMethod] = useState('COD');
  const [onlineAvailable, setOnlineAvailable] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState(null);
  const [intent, setIntent] = useState(null); // open Razorpay checkout when set
  const pendingOrder = useRef(null);
  const orderPlacedRef = useRef(false);

  const estimatedTotal = getGrandTotal();
  const kitchenId = assignedKitchen?.id || cartKitchenId;
  const addressId = selectedAddress?.addressId || selectedAddress?.id;

  useEffect(() => {
    if (pathname === '/payment-select' && !orderPlacedRef.current && items.length === 0 && !placing && !intent) {
      router.replace('/home');
    }
  }, [pathname, items.length, placing, intent, router]);

  useEffect(() => {
    let alive = true;
    promotionsService
      .getPricingConfig()
      .then((cfg) => alive && setOnlineAvailable(Boolean(cfg?.paymentMethods?.online)))
      .catch(() => alive && setOnlineAvailable(false));
    return () => {
      alive = false;
    };
  }, []);

  const goToSuccess = (order, paidMethod) => {
    orderPlacedRef.current = true;
    clearCart();
    const target = {
      pathname: '/payment-success',
      params: {
        orderId: order.id,
        method: paidMethod,
        amount: String(order.cashToCollect ?? order.totalAmount ?? order.total ?? ''),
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
  };

  const handlePlaceOrder = async () => {
    if (placing) return;
    setError(null);
    if (!items.length) {
      setError('Your basket is empty.');
      return;
    }
    if (!isBackendAddressId(addressId)) {
      router.push('/checkout-address');
      return;
    }
    if (!kitchenId) {
      setError('We could not find the kitchen for your address. Please re-check your delivery location.');
      return;
    }

    const payOnline = method === 'ONLINE' && onlineAvailable;
    setPlacing(true);
    try {
      const payload = buildCodOrderPayload({
        items,
        appliedCoupon,
        kitchenId,
        addressId,
        // One key per basket and payment method, so switching method is a new order, not a conflict.
        idempotencyKey: `${getCheckoutKey(addressId)}${payOnline ? '-online' : ''}`,
        paymentMethod: payOnline ? 'ONLINE' : 'COD',
      });
      const res = await orderRepository.createOrder(payload).catch(async (firstErr) => {
        if (!firstErr?.isNetworkError) throw firstErr;
        // If the connection dropped right after the server committed the order, retrying with the
        // same idempotencyKey safely returns the existing order (no duplicate) instead of failing.
        try {
          return await orderRepository.createOrder(payload);
        } catch (retryErr) {
          if (!retryErr?.isNetworkError) throw retryErr;
          const history = await orderRepository.getOrderHistory().catch(() => null);
          const recentMatch = (history?.orders || []).find((o) => {
            const ageMs = o?.createdAt ? Date.now() - new Date(o.createdAt).getTime() : Infinity;
            return ageMs >= 0 && ageMs < 90_000 && String(o?.kitchenId || o?.storeCode || '') === String(kitchenId);
          });
          if (recentMatch?.id) return { order: recentMatch, isDuplicate: true };
          throw retryErr;
        }
      });
      const order = res?.order;
      if (!order?.id) throw { message: 'The server did not return your order. Please check My Orders before retrying.' };
      if (!payOnline) {
        goToSuccess(order, 'COD');
        return;
      }
      if (order.paymentStatus === 'CAPTURED') {
        goToSuccess(order, 'ONLINE');
        return;
      }
      // A retried order comes back without a payment intent: ask for one for the same order.
      let payIntent = res?.paymentIntent;
      if (!payIntent) {
        const fresh = await paymentService.createPaymentIntent(order.id);
        payIntent = fresh?.paymentIntent || fresh;
      }
      if (!payIntent?.orderId || !payIntent?.keyId) {
        throw { message: 'Online payment could not be started. Please try again or choose Cash on Delivery.' };
      }
      pendingOrder.current = order;
      setIntent(payIntent); // keeps "placing" until checkout reports back
    } catch (err) {
      setError(messageFor(err));
      setPlacing(false);
    }
  };

  const onPaymentSuccess = async (response) => {
    setIntent(null);
    try {
      await paymentService.verifyPayment({
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
      });
      goToSuccess(pendingOrder.current, 'ONLINE');
    } catch (err) {
      // The webhook still confirms a real payment; the order screen shows the final state.
      setError('We received your payment but could not confirm it yet. Check My Orders in a minute before paying again.');
    } finally {
      setPlacing(false);
    }
  };

  const onPaymentDismiss = () => {
    setIntent(null);
    setPlacing(false);
    setError('Payment was not completed. Tap Pay again to retry, or choose Cash on Delivery.');
  };

  const onPaymentFailure = (message) => {
    setIntent(null);
    setPlacing(false);
    setError(message || 'Payment failed. Please try again or choose Cash on Delivery.');
  };

  const payOnlineSelected = method === 'ONLINE' && onlineAvailable;

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.container}
      header={
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8} disabled={placing}>
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.headerTitles}>
            <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
              Payment
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Step 2 of 2 • {payOnlineSelected ? 'Pay online' : 'Cash on Delivery'}
            </AppText>
          </View>
        </View>
      }
      footer={
        <View style={styles.footerBar}>
          <PrimaryButton
            title={
              placing
                ? payOnlineSelected
                  ? 'Waiting for payment...'
                  : 'Placing your order...'
                : payOnlineSelected
                  ? `Pay ₹${estimatedTotal} online`
                  : 'Place order • Pay on delivery'
            }
            onPress={handlePlaceOrder}
            loading={placing}
            disabled={placing}
            size="large"
          />
        </View>
      }
    >
      <View style={styles.cashlessBanner}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
          <AppIcon name="shield" size={13} color={colors.primary} />
          <AppText variant="caption" weight="bold" color={colors.primary}>
            {payOnlineSelected ? 'Pay securely with UPI, card or netbanking' : 'Pay in cash when your order arrives'}
          </AppText>
        </View>
        <AppText variant="tiny" color={colors.textSecondary} style={styles.bannerSub}>
          {payOnlineSelected
            ? 'Macra confirms the final amount when the order is placed. Payment is handled by Razorpay and checked by Macra before your order goes to the kitchen.'
            : 'Your final amount is confirmed by Macra when the order is placed and shown on the next screen. Please keep the exact amount ready for the rider.'}
        </AppText>
      </View>

      <View style={styles.methodsSection}>
        <AppText variant="caption" weight="heavy" color={colors.textMuted} style={styles.sectionHeader}>
          PAYMENT METHOD
        </AppText>
        <Pressable
          onPress={() => !placing && setMethod('COD')}
          style={[styles.methodCard, !payOnlineSelected && styles.methodCardSelected]}
        >
          <View style={styles.methodIconCircle}>
            <AppIcon name="dollar-sign" size={18} color={colors.accent} />
          </View>
          <View style={styles.methodTextCol}>
            <View style={styles.methodTitleRow}>
              <AppText variant="body" weight="heavy" color={colors.forestGreenDark}>
                Cash on Delivery
              </AppText>
            </View>
            <AppText variant="caption" color={colors.textSecondary}>
              Estimated total ₹{estimatedTotal} • Pay the rider in cash
            </AppText>
          </View>
          <View style={[styles.radioCircle, !payOnlineSelected && styles.radioActive]}>
            {!payOnlineSelected ? <View style={styles.radioDot} /> : null}
          </View>
        </Pressable>

        <Pressable
          onPress={() => !placing && onlineAvailable && setMethod('ONLINE')}
          disabled={!onlineAvailable}
          style={[styles.methodCard, payOnlineSelected && styles.methodCardSelected, !onlineAvailable && styles.methodCardDisabled]}
        >
          <View style={styles.methodIconCircle}>
            <AppIcon name="credit-card" size={18} color={colors.accent} />
          </View>
          <View style={styles.methodTextCol}>
            <View style={styles.methodTitleRow}>
              <AppText variant="body" weight="heavy" color={colors.forestGreenDark}>
                UPI / Cards / Netbanking
              </AppText>
            </View>
            <AppText variant="caption" color={colors.textSecondary}>
              {onlineAvailable ? 'GPay, PhonePe, Paytm, cards and more' : 'Online payment coming soon'}
            </AppText>
          </View>
          <View style={[styles.radioCircle, payOnlineSelected && styles.radioActive]}>
            {payOnlineSelected ? <View style={styles.radioDot} /> : null}
          </View>
        </Pressable>
      </View>

      {error ? (
        <View style={styles.devCard}>
          <AppText variant="caption" weight="bold" color={colors.error || '#B3261E'}>
            {error}
          </AppText>
        </View>
      ) : null}

      <RazorpayCheckout
        intent={intent}
        prefill={{
          name: customer?.name || undefined,
          email: customer?.email || undefined,
          contact: customer?.phone || undefined,
        }}
        onSuccess={onPaymentSuccess}
        onDismiss={onPaymentDismiss}
        onFailure={onPaymentFailure}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  headerTitles: {
    flex: 1,
  },
  cashlessBanner: {
    backgroundColor: colors.sageGreenLight,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
    marginBottom: spacing.lg,
  },
  bannerSub: {
    marginTop: 2,
    lineHeight: 16,
  },
  methodsSection: {
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    marginBottom: spacing.sm,
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  methodCardSelected: {
    borderColor: colors.forestGreen,
    backgroundColor: '#F8FCF8',
  },
  methodCardDisabled: {
    opacity: 0.55,
  },
  methodIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  methodTextCol: {
    flex: 1,
  },
  methodTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  popularPill: {
    backgroundColor: colors.sageGreenLight,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.xs,
    marginLeft: spacing.sm,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
  },
  radioActive: {
    borderColor: colors.forestGreen,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.forestGreen,
  },
  devCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  devHeader: {
    marginBottom: spacing.xs,
  },
  simPillsRow: {
    gap: 6,
  },
  simPill: {
    paddingVertical: 6,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  simPillActive: {
    borderColor: colors.forestGreen,
    backgroundColor: colors.sageGreenLight,
  },
  footerBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});

