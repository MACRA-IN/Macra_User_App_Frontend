/**
 * Macra Food — Order Details Screen
 * Clean receipt matching Macra's light snow/pink palette:
 * - Status banner card
 * - Dish thumbnail, Order ID & itemized list
 * - Full Bill Summary with savings celebration banner
 * - Customer, Payment Method, Date & Delivery Address card
 * - Sticky Reorder & Support/Track footer
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, StyleSheet, Pressable, Alert, Image, Platform, Animated } from 'react-native';
import { isCodOrder, paymentLabel, TERMINAL_ORDER_STATUSES } from '../utils/orderPayment';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
  PrimaryButton,
  SecondaryButton,
  LoadingIndicator,
  EmptyState,
} from '../components';
import orderRepository from '../repositories/orderRepository';
import supportRepository from '../repositories/supportRepository';
import { downloadAndOpenOrderInvoice } from '../services/api/invoiceService';
import useCartStore from '../store/useCartStore';
import useCustomerStore from '../store/useCustomerStore';

function formatMoney(value) {
  const num = Number(value || 0);
  return num % 1 === 0 ? num.toFixed(0) : num.toFixed(2);
}

function formatFullDateTime(dateValue) {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '—';
  const datePart = d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart} at ${timePart}`;
}

function maskPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(-10);
  if (digits.length < 6) return digits;
  return `${digits.slice(0, 6)}XXXX`;
}

function AnimatedSavingsStrip({ amountText }) {
  const shimmerX = useRef(new Animated.Value(-160)).current;
  const iconScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const useNativeDriver = Platform.OS !== 'web';
    const shimmerLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerX, {
          toValue: 420,
          duration: 1800,
          useNativeDriver,
        }),
        Animated.delay(900),
      ])
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(iconScale, {
          toValue: 1.18,
          duration: 600,
          useNativeDriver,
        }),
        Animated.timing(iconScale, {
          toValue: 1,
          duration: 600,
          useNativeDriver,
        }),
      ])
    );
    shimmerLoop.start();
    pulseLoop.start();
    return () => {
      shimmerLoop.stop();
      pulseLoop.stop();
    };
  }, [shimmerX, iconScale]);

  const scallops = Array.from({ length: 24 });

  return (
    <View style={styles.savingsStripWrap}>
      {/* Scalloped wavy top edge matching reference */}
      <View style={styles.scallopRow} pointerEvents="none">
        {scallops.map((_, idx) => (
          <View key={idx} style={styles.scallopDot} />
        ))}
      </View>

      <View style={styles.savingsStrip}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.savingsShimmer,
            { transform: [{ translateX: shimmerX }, { skewX: '-18deg' }] },
          ]}
        />
        <Animated.View style={{ transform: [{ scale: iconScale }] }}>
          <AppIcon name="tag" size={16} color="#FFFFFF" />
        </Animated.View>
        <AppText variant="body" weight="bold" color="#FFFFFF" style={{ marginLeft: 8 }}>
          You saved ₹{amountText} on this order!
        </AppText>
      </View>
    </View>
  );
}

export default function OrderDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { addItem, clearCart } = useCartStore();
  const { isAuthenticated, authToken, customer } = useCustomerStore();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reordering, setReordering] = useState(false);
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);
  const [orderTickets, setOrderTickets] = useState([]);
  const [ticketsState, setTicketsState] = useState('idle'); // idle | loading | ready | error
  const ticketReqSeqRef = useRef(0);

  // Immediately clear stale tickets whenever switching to a different order
  useEffect(() => {
    ticketReqSeqRef.current += 1;
    setOrderTickets([]);
    setTicketsState('idle');
  }, [params.orderId, order?.id]);

  const loadOrderTickets = useCallback(async (targetOrder) => {
    if (!targetOrder?.id || !isAuthenticated || !authToken || customer?.isGuest) {
      setOrderTickets([]);
      setTicketsState('ready');
      return;
    }
    const seq = ++ticketReqSeqRef.current;
    const targetId = String(targetOrder.id);
    const targetCode = String(targetOrder.orderCode || targetOrder.displayCode || '');
    setTicketsState('loading');
    try {
      const list = await supportRepository.getMyTickets({ orderId: targetId });
      // Ignore stale responses if the user already navigated to a different order
      if (seq !== ticketReqSeqRef.current) return;
      // Strict client-side guard: only retain tickets explicitly linked to THIS exact order
      const matching = (Array.isArray(list) ? list : []).filter((t) => {
        if (!t?.orderId) return false;
        const tid = String(t.orderId);
        return tid === targetId || (targetCode && tid === targetCode);
      });
      setOrderTickets(matching);
      setTicketsState('ready');
    } catch {
      if (seq !== ticketReqSeqRef.current) return;
      // Never assume "no ticket exists" on network/API failure
      setOrderTickets([]);
      setTicketsState('error');
    }
  }, [isAuthenticated, authToken, customer?.isGuest]);

  useFocusEffect(
    useCallback(() => {
      if (order?.id) loadOrderTickets(order);
    }, [order?.id, loadOrderTickets])
  );

  const handleSupportPress = () => {
    if (!order) return;
    if (ticketsState === 'error') {
      loadOrderTickets(order);
      return;
    }
    if (ticketsState === 'loading') return;
    if (orderTickets.length === 1) {
      router.push({ pathname: '/ticket-details', params: { ticketId: orderTickets[0].id } });
    } else if (orderTickets.length > 1) {
      router.push({ pathname: '/my-tickets', params: { orderId: order.id } });
    } else {
      router.push({ pathname: '/support-ticket', params: { orderId: order.id } });
    }
  };

  const hasUnreadTicket = orderTickets.some((t) => Number(t.unreadCount || 0) > 0);
  const supportBtnLabel =
    ticketsState === 'loading'
      ? 'Checking...'
      : ticketsState === 'error'
      ? 'Retry Support'
      : orderTickets.length === 1
      ? 'View Ticket'
      : orderTickets.length > 1
      ? 'View Tickets'
      : 'Support';

  const handleInvoice = async () => {
    if (!order || downloadingInvoice) return;
    try {
      setDownloadingInvoice(true);
      const code = order.displayCode || order.orderCode || order.id;
      const result = await downloadAndOpenOrderInvoice(order.id, code);
      if (result?.invoiceType === 'DRAFT_PREVIEW') {
        Alert.alert(
          'Provisional bill downloaded',
          'This is a provisional copy of your bill. The final bill will be available here soon.'
        );
      } else if (Platform.OS === 'web') {
        Alert.alert('Invoice Downloaded', `Saved ${result.filename}`);
      }
    } catch (err) {
      Alert.alert('Invoice Unavailable', err?.message || 'Could not download the invoice right now. Please try again.');
    } finally {
      setDownloadingInvoice(false);
    }
  };

  useEffect(() => {
    loadOrderDetails();
  }, [params.orderId, isAuthenticated, authToken]);

  const loadOrderDetails = async () => {
    if (!isAuthenticated || !authToken || customer?.isGuest) {
      setOrder(null);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await orderRepository.getOrderHistory();
      if (res.success && res.orders.length > 0) {
        const found = params.orderId
          ? res.orders.find((o) => o.id === params.orderId)
          : res.orders[0];
        setOrder(found || res.orders[0]);
      }
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  const handleReorder = async () => {
    if (!order) return;
    setReordering(true);
    try {
      const res = await orderRepository.revalidateAndPrepareReorder(order.id);
      const itemsToAdd = res?.revalidatedItems || res?.items || [];

      if (!res?.success || itemsToAdd.length === 0) {
        const msg = res?.error || 'Items are currently unavailable.';
        if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') {
          window.alert(msg);
        } else {
          Alert.alert('Unable to Reorder', msg);
        }
        return;
      }

      clearCart();
      const targetKitchenId = res?.kitchenId || order.kitchenId || order.kitchen?.id || null;
      itemsToAdd.forEach((item) => {
        addItem(
          item.product,
          item.quantity || 1,
          item.kitchenId || targetKitchenId,
          item.customizations?.length ? item.customizations : [],
          item.unitPrice
        );
      });

      if (res.priceChangesDetected && Platform.OS !== 'web') {
        Alert.alert(
          'Prices Updated',
          'Some catalogue prices or ingredients have changed since this meal was placed. Updated prices are now in your basket.',
          [{ text: 'View Basket', onPress: () => router.push('/cart') }]
        );
      } else {
        router.push('/cart');
      }
    } catch (err) {
      const msg = err?.message || 'Could not reorder items right now.';
      if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') {
        window.alert(msg);
      } else {
        Alert.alert('Unable to Reorder', msg);
      }
    } finally {
      setReordering(false);
    }
  };

  if (loading) {
    return (
      <ScreenContainer safeArea style={{ backgroundColor: colors.background }} contentContainerStyle={styles.centerContainer}>
        <LoadingIndicator />
      </ScreenContainer>
    );
  }

  if (!order) {
    return (
      <ScreenContainer safeArea style={{ backgroundColor: colors.background }} contentContainerStyle={styles.centerContainer}>
        <EmptyState
          iconName="shopping-bag"
          title="Order Not Found"
          description="We couldn't locate the requested order details."
          actionLabel="View Your Orders"
          onAction={() => router.push('/orders')}
        />
      </ScreenContainer>
    );
  }

  const firstItem = order.items?.[0] || null;
  const heroImage = firstItem?.image || firstItem?.imageUrl || null;
  const heroTitle =
    firstItem?.name ||
    (order.items?.length > 0 ? `${order.items.length} items` : `Order #${order.displayCode || order.id}`);
  const displayCode = order.displayCode || order.orderCode || order.id;
  const isDelivered = order.status === 'DELIVERED';
  const isCancelled = order.status === 'CANCELLED' || order.status === 'PAYMENT_FAILED';
  const isTerminal = TERMINAL_ORDER_STATUSES.includes(order.status);

  const statusHeadline = isDelivered
    ? 'Order was delivered'
    : isCancelled
    ? 'Order was cancelled'
    : order.status === 'OUT_FOR_DELIVERY'
    ? 'Order is out for delivery'
    : order.status === 'READY_FOR_PICKUP'
    ? 'Order is ready for pickup'
    : order.status === 'PREPARING'
    ? 'Order is being prepared'
    : 'Order was confirmed';

  const subtotalVal = Number(order.subtotal ?? order.totalAmount ?? 0);
  const discountVal = Number(order.discountAmount ?? order.discount ?? 0);
  const deliveryVal = Number(order.deliveryFee ?? 0);
  const taxesVal = Number(order.taxes ?? 0);
  const packagingVal = Number(order.packagingFee ?? 0);
  const totalSaved = discountVal;

  return (
    <ScreenContainer
      scrollable
      safeArea
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      header={
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.push('/orders'))}
            style={styles.backBtn}
            hitSlop={10}
            accessibilityLabel="Go back"
          >
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.headerTitleOverlay} pointerEvents="none">
            <AppText
              variant="h3"
              weight="bold"
              color={colors.textPrimary}
              align="center"
              numberOfLines={1}
            >
              Order Details
            </AppText>
          </View>
          <Pressable
            onPress={handleSupportPress}
            style={styles.supportPill}
            hitSlop={8}
            accessibilityLabel={supportBtnLabel}
          >
            <AppIcon name="message-square" size={13} color={colors.accent} />
            <AppText variant="caption" weight="bold" color={colors.accent} style={{ marginLeft: 4 }}>
              {supportBtnLabel}
            </AppText>
            {hasUnreadTicket ? <View style={styles.supportUnreadDot} /> : null}
          </Pressable>
        </View>
      }
      footer={
        <View style={styles.footerBar}>
          <PrimaryButton
            title={reordering ? 'Adding...' : 'Reorder'}
            icon={<AppIcon name="refresh" size={15} color="#FFFFFF" />}
            iconPosition="left"
            onPress={handleReorder}
            disabled={reordering}
            style={styles.reorderBtn}
          />
          <SecondaryButton
            title={downloadingInvoice ? 'Loading...' : 'Invoice'}
            icon={<AppIcon name="receipt" size={15} color={colors.primary} />}
            iconPosition="left"
            onPress={handleInvoice}
            loading={downloadingInvoice}
            disabled={downloadingInvoice}
            style={styles.secondaryBtn}
          />
        </View>
      }
    >
      {/* Status Banner */}
      <View style={styles.statusBannerCard}>
        <View
          style={[
            styles.statusIconWrap,
            isCancelled && { backgroundColor: '#FEE2E2' },
            isDelivered && { backgroundColor: '#DCFCE7' },
          ]}
        >
          <AppIcon
            name={isDelivered ? 'check-circle' : isCancelled ? 'x' : 'package'}
            size={18}
            color={isDelivered ? '#15803D' : isCancelled ? '#DC2626' : colors.accent}
          />
        </View>
        <AppText variant="body" weight="bold" color={colors.textPrimary}>
          {statusHeadline}
        </AppText>
      </View>

      {/* Dish & Order ID Card */}
      <View style={styles.card}>
        <View style={styles.dishHeaderRow}>
          {heroImage ? (
            <Image source={{ uri: heroImage }} style={styles.heroThumb} resizeMode="cover" />
          ) : (
            <View style={[styles.heroThumb, styles.heroThumbPlaceholder]}>
              <AppIcon name="shopping-bag" size={22} color={colors.accent} />
            </View>
          )}
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <AppText variant="h3" weight="bold" color={colors.textPrimary} numberOfLines={2}>
              {heroTitle}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
              Order ID: #{displayCode}
            </AppText>
          </View>
        </View>

        <View style={styles.dashedDivider} />

        {order.items?.map((item, idx) => (
          <View key={item.id || idx} style={[styles.itemRow, idx > 0 && { marginTop: spacing.sm }]}>
            {typeof item.isVeg === 'boolean' && (
              <View
                style={[
                  styles.dietaryBox,
                  { borderColor: item.isVeg ? colors.veg : colors.nonVeg },
                ]}
              >
                <View
                  style={[
                    styles.dietaryDot,
                    { backgroundColor: item.isVeg ? colors.veg : colors.nonVeg },
                  ]}
                />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                {item.quantity || 1} × {item.name}
              </AppText>
              {item.customizations?.length > 0 && (
                <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
                  {item.customizations.map((c) => `+ ${c.name}`).join(', ')}
                </AppText>
              )}
            </View>
            <AppText variant="body" weight="bold" color={colors.textPrimary} style={{ marginLeft: spacing.sm }}>
              ₹{formatMoney((item.unitPrice || item.price || 0) * (item.quantity || 1))}
            </AppText>
          </View>
        ))}
      </View>

      {/* Bill Summary Card with Savings Banner */}
      <View style={[styles.card, { paddingBottom: totalSaved > 0 ? 0 : spacing.lg, overflow: 'hidden' }]}>
        <View style={styles.billHeaderRow}>
          <View style={styles.billIconWrap}>
            <AppIcon name="receipt" size={16} color={colors.primary} />
          </View>
          <AppText variant="h3" weight="bold" color={colors.textPrimary}>
            Bill Summary
          </AppText>
        </View>

        <View style={styles.billRow}>
          <AppText variant="body" color={colors.textSecondary}>Item total</AppText>
          <AppText variant="body" weight="semibold" color={colors.textPrimary}>
            ₹{formatMoney(subtotalVal)}
          </AppText>
        </View>

        {discountVal > 0 && (
          <View style={styles.billRow}>
            <AppText variant="body" color="#15803D">
              Coupon discount{order.appliedCoupon ? ` (${order.appliedCoupon})` : ''}
            </AppText>
            <AppText variant="body" weight="semibold" color="#15803D">
              -₹{formatMoney(discountVal)}
            </AppText>
          </View>
        )}

        <View style={styles.billRow}>
          <AppText variant="body" color={colors.textSecondary}>GST (govt. taxes)</AppText>
          <AppText variant="body" weight="semibold" color={colors.textPrimary}>
            ₹{formatMoney(taxesVal)}
          </AppText>
        </View>

        <View style={styles.billRow}>
          <AppText variant="body" color={colors.textSecondary}>Packaging charges</AppText>
          <AppText variant="body" weight="semibold" color={colors.textPrimary}>
            ₹{formatMoney(packagingVal)}
          </AppText>
        </View>

        <View style={styles.billRow}>
          <AppText variant="body" color={colors.textSecondary}>Delivery partner fee</AppText>
          <AppText variant="body" weight="semibold" color={deliveryVal === 0 ? '#2563EB' : colors.textPrimary}>
            {deliveryVal === 0 ? 'FREE' : `₹${formatMoney(deliveryVal)}`}
          </AppText>
        </View>

        <View style={styles.solidDivider} />

        <View style={[styles.billRow, { marginBottom: totalSaved > 0 ? spacing.md : 0 }]}>
          <AppText variant="body" weight="bold" color={colors.textPrimary}>
            {isCodOrder(order) && order.paymentStatus !== 'COLLECTED' ? 'Total' : 'Paid'}
          </AppText>
          <AppText variant="h3" weight="bold" color={colors.textPrimary}>
            ₹{formatMoney(order.totalAmount)}
          </AppText>
        </View>

        {totalSaved > 0 && <AnimatedSavingsStrip amountText={formatMoney(totalSaved)} />}
      </View>

      {/* Customer, Payment & Address Details Card */}
      <View style={styles.card}>
        <View style={styles.receiverHeader}>
          <View style={styles.receiverAvatar}>
            <AppIcon name="user" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1, marginLeft: spacing.sm + 2 }}>
            <AppText variant="body" weight="bold" color={colors.textPrimary}>
              {order.receiverName || customer?.name || 'Customer'}
            </AppText>
            {(order.receiverPhone || customer?.phone) ? (
              <AppText variant="caption" color={colors.textSecondary}>
                {maskPhone(order.receiverPhone || customer?.phone)}
              </AppText>
            ) : null}
          </View>
        </View>

        <View style={styles.metaRow}>
          <AppIcon name="credit-card" size={16} color={colors.textSecondary} />
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <AppText variant="caption" weight="bold" color={colors.textPrimary}>
              Payment method
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
              {paymentLabel(order)}
            </AppText>
          </View>
        </View>

        <View style={styles.metaRow}>
          <AppIcon name="calendar" size={16} color={colors.textSecondary} />
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <AppText variant="caption" weight="bold" color={colors.textPrimary}>
              Payment date
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
              {formatFullDateTime(order.createdAt)}
            </AppText>
          </View>
        </View>

        <View style={[styles.metaRow, { marginBottom: 0 }]}>
          <AppIcon name="map-pin" size={16} color={colors.textSecondary} />
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <AppText variant="caption" weight="bold" color={colors.textPrimary}>
              Delivery address
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
              {order.deliveryAddress || 'Delivery address'}
            </AppText>
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxl,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleOverlay: {
    position: 'absolute',
    left: 64,
    right: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  supportPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  supportUnreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#FF2B85',
    marginLeft: 5,
  },
  statusBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.sm + 2,
    ...shadows.subtle,
  },
  statusIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.subtle,
  },
  dishHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroThumb: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
  },
  heroThumbPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
  },
  dashedDivider: {
    height: 1,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderLight,
    marginVertical: spacing.md,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  dietaryBox: {
    width: 14,
    height: 14,
    borderWidth: 1.5,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    marginTop: 3,
  },
  dietaryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  billHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  billIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  solidDivider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.sm,
  },
  savingsStripWrap: {
    marginHorizontal: -spacing.lg,
    marginTop: 6,
  },
  scallopRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    height: 8,
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  scallopDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#1E4DB7',
    marginTop: 1,
  },
  savingsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E4DB7',
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    overflow: 'hidden',
    position: 'relative',
  },
  savingsShimmer: {
    position: 'absolute',
    top: -12,
    bottom: -12,
    width: 72,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  receiverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: spacing.md,
    marginBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  receiverAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  footerBar: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  reorderBtn: {
    flex: 1,
  },
  secondaryBtn: {
    flex: 1,
  },
});
