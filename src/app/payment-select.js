/**
 * Macra Food — Payment Step (Zomato / Swiggy-style Payment Selector)
 *
 * Groups every supported payment method cleanly:
 * - UPI: Google Pay, PhonePe, Paytm, BHIM UPI, Enter UPI ID
 * - Cards: Credit & Debit Cards (Visa, Mastercard, RuPay & more)
 * - More Payment Options: Netbanking, Wallets
 * - Pay on Delivery: Cash on Delivery
 *
 * Security & order-confirmation rules:
 * - Prices, discounts, taxes and the final payable amount are always computed by the server.
 * - Online orders are NEVER marked confirmed until the server verifies Razorpay's signature
 *   AND confirms capture status via Razorpay's API / webhook.
 * - Retrying the same basket reuses the idempotency key to prevent duplicate orders.
 * - COD continues working independently with zero gateway calls.
 */

import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Pressable, Platform } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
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
import { isKitchenClosed, isKitchenClosedError, kitchenClosedErrorMessage, kitchenClosedMessage } from '../utils/kitchenStatus';
import useKitchenOpenStatus from '../hooks/useKitchenOpenStatus';
import { fontStyle } from '../theme/typography';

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
    return 'We could not confirm your order because the connection dropped. Tap retry again: you will not be charged twice or get a duplicate order.';
  }
  if (isKitchenClosedError(err)) return kitchenClosedErrorMessage(err);
  switch (err?.code) {
    case 'ONLINE_PAYMENT_UNAVAILABLE':
    case 'PAYMENT_PROVIDER_UNAVAILABLE':
      return 'Online payment is not available right now. Please choose Cash on Delivery.';
    case 'IDEMPOTENCY_CONFLICT':
      return 'Your basket changed while the order was being placed. Please review it and try again.';
    default:
      return err?.message || 'We could not place your order. Please try again.';
  }
}

function formatAmount(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return Number.isInteger(num) ? String(num) : num.toFixed(2);
}

// Crisp brand badges (inline SVG — zero emojis, zero missing icon fallbacks)
function GPayBadge() {
  return (
    <View style={[styles.badgeBox, { backgroundColor: '#FFFFFF', borderColor: '#E2E8F0' }]}>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path d="M21.8 12.2c0-.7-.1-1.3-.2-1.9H12v3.7h5.5c-.2 1.2-1 2.3-2 3v2.5h3.2c1.9-1.7 3.1-4.3 3.1-7.3z" fill="#4285F4" />
        <Path d="M12 22c2.8 0 5.1-.9 6.8-2.5l-3.2-2.5c-.9.6-2.1 1-3.6 1-2.7 0-5.1-1.8-5.9-4.3H2.8v2.6C4.5 19.7 8 22 12 22z" fill="#34A853" />
        <Path d="M6.1 13.7c-.2-.6-.3-1.2-.3-1.7s.1-1.2.3-1.7V7.7H2.8C2.1 9 1.7 10.5 1.7 12s.4 3 1.1 4.3l3.3-2.6z" fill="#FBBC05" />
        <Path d="M12 6c1.5 0 2.9.5 4 1.5l3-3C17.1 2.9 14.8 2 12 2 8 2 4.5 4.3 2.8 7.7l3.3 2.6C6.9 7.8 9.3 6 12 6z" fill="#EA4335" />
      </Svg>
    </View>
  );
}

function PhonePeBadge() {
  return (
    <View style={[styles.badgeBox, { backgroundColor: '#5F259F', borderColor: '#5F259F' }]}>
      <AppText fixedScale style={styles.badgeWhiteText}>Pe</AppText>
    </View>
  );
}

function PaytmBadge() {
  return (
    <View style={[styles.badgeBox, { backgroundColor: '#FFFFFF', borderColor: '#BAE6FD' }]}>
      <AppText fixedScale style={[styles.badgeSmallText, { color: '#002E6E' }]}>
        Pay<AppText fixedScale style={[styles.badgeSmallText, { color: '#00BAF2' }]}>tm</AppText>
      </AppText>
    </View>
  );
}

function BhimBadge() {
  return (
    <View style={[styles.badgeBox, { backgroundColor: '#FFF7ED', borderColor: '#FED7AA' }]}>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path d="M8 4l7 8-7 8V4z" fill="#F97316" />
        <Path d="M12 4l7 8-7 8v-4l3.5-4L12 8V4z" fill="#16A34A" />
      </Svg>
    </View>
  );
}

function UpiIdBadge() {
  return (
    <View style={[styles.badgeBox, { backgroundColor: '#FFF1F6', borderColor: '#FFCAE4' }]}>
      <AppText fixedScale style={[styles.badgeSmallText, { color: colors.primary }]}>UPI</AppText>
    </View>
  );
}

function CardBadge() {
  return (
    <View style={[styles.badgeBox, { backgroundColor: '#FFF1F6', borderColor: '#FFCAE4' }]}>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Rect x="2.5" y="5.5" width="19" height="13" rx="2.5" stroke={colors.primary} strokeWidth={1.9} />
        <Path d="M2.5 10h19" stroke={colors.primary} strokeWidth={1.9} />
        <Path d="M6.5 14.5h4" stroke={colors.primary} strokeWidth={1.9} strokeLinecap="round" />
      </Svg>
    </View>
  );
}

function BankBadge() {
  return (
    <View style={[styles.badgeBox, { backgroundColor: '#FFF1F6', borderColor: '#FFCAE4' }]}>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path d="M3 10l9-6 9 6H3z" stroke={colors.primary} strokeWidth={1.8} strokeLinejoin="round" />
        <Path d="M6 10v7M10 10v7M14 10v7M18 10v7M3 19h18" stroke={colors.primary} strokeWidth={1.8} strokeLinecap="round" />
      </Svg>
    </View>
  );
}

function WalletBadge() {
  return (
    <View style={[styles.badgeBox, { backgroundColor: '#FFF1F6', borderColor: '#FFCAE4' }]}>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="6" width="18" height="13" rx="2.5" stroke={colors.primary} strokeWidth={1.8} />
        <Path d="M16 12.5h5v2h-5a1 1 0 110-2z" stroke={colors.primary} strokeWidth={1.5} />
      </Svg>
    </View>
  );
}

function CodBadge() {
  return (
    <View style={[styles.badgeBox, { backgroundColor: '#ECFDF5', borderColor: '#BBF7D0' }]}>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Rect x="2.5" y="6" width="19" height="12" rx="2" stroke="#15803D" strokeWidth={1.8} />
        <Circle cx="12" cy="12" r="2.6" stroke="#15803D" strokeWidth={1.8} />
      </Svg>
    </View>
  );
}

const ONLINE_UPI_OPTIONS = [
  { id: 'gpay', label: 'Google Pay', sub: 'Pay instantly via GPay', preferredMethod: 'upi', badge: GPayBadge },
  { id: 'phonepe', label: 'PhonePe', sub: 'Fast UPI checkout', preferredMethod: 'upi', badge: PhonePeBadge },
  { id: 'paytm', label: 'Paytm UPI', sub: 'UPI via Paytm app', preferredMethod: 'upi', badge: PaytmBadge },
  { id: 'bhim', label: 'BHIM UPI', sub: 'Pay with BHIM app', preferredMethod: 'upi', badge: BhimBadge },
  { id: 'upi_id', label: 'Pay via UPI ID / QR', sub: 'Enter any UPI ID or scan QR', preferredMethod: 'upi', badge: UpiIdBadge },
];

const ONLINE_OTHER_OPTIONS = [
  { id: 'card', label: 'Credit & Debit Cards', sub: 'Visa, Mastercard, RuPay & more', preferredMethod: 'card', badge: CardBadge },
  { id: 'netbanking', label: 'Netbanking', sub: 'All major Indian banks', preferredMethod: 'netbanking', badge: BankBadge },
  { id: 'wallet', label: 'Wallets', sub: 'Amazon Pay, Mobikwik & more', preferredMethod: 'wallet', badge: WalletBadge },
];

const ALL_ONLINE_OPTIONS = [...ONLINE_UPI_OPTIONS, ...ONLINE_OTHER_OPTIONS];

export default function PaymentSelectScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const { items, appliedCoupon, cartKitchenId, getGrandTotal, getCheckoutKey, clearCart } = useCartStore();
  const { selectedAddress, assignedKitchen, customer } = useCustomerStore();

  const [selectedId, setSelectedId] = useState('cod'); // default safe until pricing config confirms online
  const [onlineAvailable, setOnlineAvailable] = useState(false);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState(null);
  const [intent, setIntent] = useState(null);
  const pendingOrder = useRef(null);
  const orderPlacedRef = useRef(false);
  const verifyingRef = useRef(false);

  const estimatedTotal = getGrandTotal();
  const formattedTotal = formatAmount(estimatedTotal);
  const kitchenId = assignedKitchen?.id || cartKitchenId;
  const addressId = selectedAddress?.addressId || selectedAddress?.id;
  const kitchenStatus = useKitchenOpenStatus(kitchenId);
  const kitchenClosed = isKitchenClosed(kitchenStatus);

  useEffect(() => {
    if (pathname === '/payment-select' && !orderPlacedRef.current && items.length === 0 && !placing && !intent) {
      router.replace('/home');
    }
  }, [pathname, items.length, placing, intent, router]);

  useEffect(() => {
    let alive = true;
    promotionsService
      .getPricingConfig()
      .then((cfg) => {
        if (!alive) return;
        const available = Boolean(cfg?.paymentMethods?.online);
        setOnlineAvailable(available);
        if (available) {
          setSelectedId((prev) => (prev === 'cod' ? 'gpay' : prev));
        }
      })
      .catch(() => alive && setOnlineAvailable(false))
      .finally(() => alive && setLoadingConfig(false));
    return () => {
      alive = false;
    };
  }, []);

  const selectedOnlineObj = ALL_ONLINE_OPTIONS.find((opt) => opt.id === selectedId) || null;
  const payOnlineSelected = Boolean(onlineAvailable && selectedOnlineObj);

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

    const payOnline = payOnlineSelected;
    setPlacing(true);
    try {
      const payload = buildCodOrderPayload({
        items,
        appliedCoupon,
        kitchenId,
        addressId,
        idempotencyKey: `${getCheckoutKey(addressId)}${payOnline ? '-online' : ''}`,
        paymentMethod: payOnline ? 'ONLINE' : 'COD',
      });
      const res = await orderRepository.createOrder(payload).catch(async (firstErr) => {
        if (!firstErr?.isNetworkError) throw firstErr;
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
      if (!order?.id) throw { message: 'The server did not return your order. Please check Your Orders before retrying.' };
      if (!payOnline) {
        goToSuccess(order, 'COD');
        return;
      }
      if (order.paymentStatus === 'CAPTURED') {
        goToSuccess(order, 'ONLINE');
        return;
      }
      let payIntent = res?.paymentIntent;
      if (!payIntent) {
        const fresh = await paymentService.createPaymentIntent(order.id);
        payIntent = fresh?.paymentIntent || fresh;
      }
      if (!payIntent?.orderId || !payIntent?.keyId) {
        throw { message: 'Online payment could not be started. Please try again or choose Cash on Delivery.' };
      }
      pendingOrder.current = order;
      setIntent(payIntent);
    } catch (err) {
      setError(messageFor(err));
      setPlacing(false);
    }
  };

  const onPaymentSuccess = async (response) => {
    if (verifyingRef.current) return;
    verifyingRef.current = true;
    setIntent(null);
    setVerifying(true);
    const currentOrder = pendingOrder.current;
    try {
      const verifyRes = await paymentService.verifyPayment({
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
      });
      if (verifyRes?.pending || verifyRes?.paymentStatus === 'AUTHORIZED') {
        router.replace({
          pathname: '/payment-pending',
          params: { orderId: currentOrder?.id || '', fromCheckout: '1' },
        });
        return;
      }
      if (verifyRes?.refundRequired) {
        router.replace({
          pathname: '/payment-failed',
          params: {
            orderId: currentOrder?.id || '',
            reason: 'Your order reservation expired before payment capture. A refund has been flagged.',
          },
        });
        return;
      }
      goToSuccess(verifyRes?.order || currentOrder, 'ONLINE');
    } catch (err) {
      if (currentOrder?.id) {
        router.replace({
          pathname: '/payment-pending',
          params: { orderId: currentOrder.id, fromCheckout: '1' },
        });
        return;
      }
      setError('We received your payment but could not confirm it yet. Check Your Orders in a minute before paying again.');
    } finally {
      verifyingRef.current = false;
      setVerifying(false);
      setPlacing(false);
    }
  };

  const onPaymentDismiss = () => {
    setIntent(null);
    setPlacing(false);
    setError('Payment was cancelled. Your order has not been confirmed — tap Pay to try again or select Cash on Delivery.');
  };

  const onPaymentFailure = (message) => {
    setIntent(null);
    setPlacing(false);
    setError(message || 'Payment failed. Your order has not been confirmed — please retry or choose Cash on Delivery.');
  };

  const renderMethodRow = (opt, isLast, disabled = false) => {
    const selected = selectedId === opt.id && !disabled;
    const BadgeComponent = opt.badge;
    return (
      <View key={opt.id}>
        <Pressable
          onPress={() => !placing && !disabled && setSelectedId(opt.id)}
          disabled={disabled || placing}
          style={({ pressed }) => [
            styles.optionRow,
            selected && styles.optionRowSelected,
            disabled && styles.optionRowDisabled,
            pressed && !disabled && { opacity: 0.85 },
          ]}
          accessibilityRole="radio"
          accessibilityState={{ selected, disabled }}
        >
          <BadgeComponent />
          <View style={styles.optionTextCol}>
            <AppText variant="body" weight="bold" color="#0F172A">
              {opt.label}
            </AppText>
            <AppText variant="caption" color="#64748B" style={{ marginTop: 1 }}>
              {opt.sub}
            </AppText>
          </View>
          <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
            {selected ? <View style={styles.radioInner} /> : null}
          </View>
        </Pressable>
        {!isLast ? <View style={styles.rowDivider} /> : null}
      </View>
    );
  };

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
            <AppText variant="title" weight="bold" color="#0F172A">
              Payment Options
            </AppText>
            <AppText variant="caption" color="#64748B">
              To pay: ₹{formattedTotal} • Secured by Razorpay
            </AppText>
          </View>
        </View>
      }
      footer={
        <View style={styles.footerBar}>
          <PrimaryButton
            title={
              verifying
                ? 'Verifying your payment...'
                : placing
                ? payOnlineSelected
                  ? 'Opening secure checkout...'
                  : 'Placing your order...'
                : payOnlineSelected
                ? `Pay ₹${formattedTotal} via ${selectedOnlineObj?.label || 'Online'}`
                : `Place Order • ₹${formattedTotal}`
            }
            onPress={handlePlaceOrder}
            loading={placing || verifying}
            disabled={placing || verifying || loadingConfig || (kitchenClosed && !intent)}
            size="large"
          />
        </View>
      }
    >
      {/* Trust Notice */}
      <View style={styles.trustBanner}>
        <AppIcon name="shield" size={15} color={colors.primary} />
        <AppText variant="caption" weight="semibold" color="#4A2B3A" style={{ flex: 1, marginLeft: 8 }}>
          Your order is sent to the kitchen only after payment is verified.
        </AppText>
      </View>

      {kitchenClosed && !error ? (
        <View style={styles.errorCard}>
          <AppText variant="caption" weight="bold" color="#B91C1C">
            {kitchenClosedMessage(kitchenStatus?.opensAt)}
          </AppText>
        </View>
      ) : null}

      {error ? (
        <View style={styles.errorCard}>
          <AppText variant="caption" weight="bold" color="#B91C1C">
            {error}
          </AppText>
        </View>
      ) : null}

      {/* UPI Section */}
      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeaderRow}>
          <AppText variant="caption" weight="bold" color="#64748B" style={styles.sectionLabel}>
            PAY BY ANY UPI APP
          </AppText>
          {!onlineAvailable && !loadingConfig ? (
            <AppText variant="tiny" weight="semibold" color="#B45309">
              Temporarily unavailable
            </AppText>
          ) : null}
        </View>
        <View style={styles.groupCard}>
          {ONLINE_UPI_OPTIONS.map((opt, idx) =>
            renderMethodRow(opt, idx === ONLINE_UPI_OPTIONS.length - 1, !onlineAvailable)
          )}
        </View>
      </View>

      {/* Cards & More Options */}
      <View style={styles.sectionBlock}>
        <AppText variant="caption" weight="bold" color="#64748B" style={styles.sectionLabel}>
          CARDS, NETBANKING & WALLETS
        </AppText>
        <View style={styles.groupCard}>
          {ONLINE_OTHER_OPTIONS.map((opt, idx) =>
            renderMethodRow(opt, idx === ONLINE_OTHER_OPTIONS.length - 1, !onlineAvailable)
          )}
        </View>
      </View>

      {/* Cash on Delivery */}
      <View style={styles.sectionBlock}>
        <AppText variant="caption" weight="bold" color="#64748B" style={styles.sectionLabel}>
          PAY ON DELIVERY
        </AppText>
        <View style={styles.groupCard}>
          {renderMethodRow(
            {
              id: 'cod',
              label: 'Cash on Delivery',
              sub: `Pay ₹${formattedTotal} when your order arrives`,
              badge: CodBadge,
            },
            true,
            false
          )}
        </View>
      </View>

      <RazorpayCheckout
        intent={intent}
        preferredMethod={selectedOnlineObj?.preferredMethod || null}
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
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: 110,
    backgroundColor: '#FFFBFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3E1EA',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF1F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerTitles: {
    flex: 1,
  },
  trustBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5F9',
    borderWidth: 1,
    borderColor: '#FFCAE4',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  sectionBlock: {
    marginBottom: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sectionLabel: {
    letterSpacing: 0.6,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  groupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F3E1EA',
    overflow: 'hidden',
    ...shadows.subtle,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: '#FFFFFF',
  },
  optionRowSelected: {
    backgroundColor: '#FFF5F9',
  },
  optionRowDisabled: {
    opacity: 0.5,
  },
  badgeBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    flexShrink: 0,
  },
  badgeWhiteText: {
    color: '#FFFFFF',
    ...fontStyle('caption', 800),
  },
  badgeSmallText: {
    ...fontStyle('micro', 800),
  },
  optionTextCol: {
    flex: 1,
    minWidth: 0,
    paddingRight: 10,
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#F3E8EE',
    marginLeft: 66,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioOuterSelected: {
    borderColor: colors.primary,
  },
  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: colors.primary,
  },
  footerBar: {
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 24 : 14,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F3E1EA',
  },
});
