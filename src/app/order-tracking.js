/**
 * Macra Food — Compact Live Order Tracking & Completed Order Experience
 * - Active state: compact no-bloat screen with status, road-based tracking map + recenter,
 *   responsive 5-stage horizontal progress bar + expandable timeline, rider card (call + real-time chat),
 *   and collapsible Order Summary bottom sheet.
 * - Completed state: automatically transitions to dedicated Delivered Fresh screen with
 *   separated Food & Rider Review sheets and stops live GPS/route updates.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  BackHandler,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Svg, { Path } from 'react-native-svg';
import { colors, radius, shadows, spacing } from '../theme';
import { AppIcon, AppText, EmptyState } from '../components';
import { OrderTrackingSkeleton } from '../components/common/Skeletons';
import DesktopHeader from '../components/layout/DesktopHeader';
import LiveTrackingMap from '../components/common/LiveTrackingMap';
import OrderSummarySheet from '../components/orders/OrderSummarySheet';
import OrderDeliveredView from '../components/orders/OrderDeliveredView';
import FoodReviewSheet from '../components/orders/FoodReviewSheet';
import RiderReviewSheet from '../components/orders/RiderReviewSheet';
import RiderChatSheet from '../components/orders/RiderChatSheet';
import { resolveRouteCoordinates } from '../services/routes/routeService';
import {
  joinOrderRoom,
  leaveOrderRoom,
  onOrderSocketReconnect,
  subscribeOrderSocket,
} from '../services/socket/orderSocketService';
import {
  endOrderLiveActivity,
  syncOrderLiveActivity,
} from '../services/notifications/liveActivityService';
import orderRepository from '../repositories/orderRepository';
import orderService from '../services/api/orderService';
import useCustomerStore from '../store/useCustomerStore';
import useCartStore from '../store/useCartStore';
import { formatEtaRange, rangeFrom, smoothRange } from '../utils/eta';
import { cancellationMessage, paymentLabel } from '../utils/orderPayment';
import { fontMetrics, fontStyle } from '../theme/typography';

const TERMINAL_STATUSES = [
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
  'DELIVERY_FAILED',
  'PAYMENT_FAILED',
];

const STAGES = [
  { key: 'CONFIRMED', shortLabel: 'Confirmed', fullTitle: 'Order Confirmed', subtitle: 'Kitchen has received your order ticket', icon: 'check' },
  { key: 'PREPARING', shortLabel: 'Preparing', fullTitle: 'Preparing Your Order', subtitle: 'Chef is cooking your meal fresh', icon: 'utensils' },
  { key: 'READY_FOR_PICKUP', shortLabel: 'Ready', fullTitle: 'Ready for Pickup', subtitle: 'Packed and waiting for the rider', icon: 'package' },
  { key: 'OUT_FOR_DELIVERY', shortLabel: 'On the Way', fullTitle: 'Out for Delivery', subtitle: 'Your rider is bringing your fresh meal', icon: 'truck' },
  { key: 'DELIVERED', shortLabel: 'Delivered', fullTitle: 'Delivered Fresh', subtitle: 'Safely handed over at your doorstep', icon: 'check-circle' },
];

function stageIndexForStatus(status) {
  switch (status) {
    case 'CONFIRMED':
    case 'ACCEPTED':
      return 0;
    case 'COOKING':
    case 'PREPARING':
      return 1;
    case 'READY_FOR_PICKUP':
    case 'READY':
    case 'PICKUP':
      return 2;
    case 'OUT_FOR_DELIVERY':
      return 3;
    case 'DELIVERED':
      return 4;
    default:
      return 0;
  }
}

export default function OrderTrackingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isMobileViewport = width <= 480;

  const [order, setOrder] = useState(null);
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [showTimelineDetails, setShowTimelineDetails] = useState(false);
  const [showSummarySheet, setShowSummarySheet] = useState(false);
  const [showChatSheet, setShowChatSheet] = useState(params.chat === '1');
  const [showFoodReviewSheet, setShowFoodReviewSheet] = useState(false);
  const [showRiderReviewSheet, setShowRiderReviewSheet] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [recenterTrigger, setRecenterTrigger] = useState(0);

  const backoffUntilRef = useRef(0);

  const handleBackNavigation = () => {
    if (params.fromCheckout === '1') {
      router.replace('/home');
      return;
    }
    try {
      if (router.canGoBack()) router.back();
      else router.replace('/orders');
    } catch {
      router.replace('/orders');
    }
  };

  useEffect(() => {
    if (params.fromCheckout !== '1') return undefined;
    if (Platform.OS === 'android') {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        router.replace('/home');
        return true;
      });
      return () => sub.remove();
    }
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const onPopState = () => {
        router.replace('/home');
      };
      window.addEventListener('popstate', onPopState);
      return () => window.removeEventListener('popstate', onPopState);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.fromCheckout]);

  const refreshTracking = async (id) => {
    if (!id || Date.now() < backoffUntilRef.current) return;
    try {
      const res = await orderService.trackOrder(id);
      if (res?.order) {
        setOrder((prev) => ({
          ...(prev || {}),
          ...res.order,
          review: res.order.review ?? prev?.review,
        }));
      }
      if (res?.tracking) setTracking(res.tracking);
      if (res?.order) {
        if (TERMINAL_STATUSES.includes(res.order.status)) {
          endOrderLiveActivity(res.order.id);
        } else {
          syncOrderLiveActivity(res.order, res.tracking);
        }
      }
    } catch (err) {
      if ((err?.statusCode || err?.status) === 429) {
        backoffUntilRef.current = Date.now() + 30000;
        return;
      }
      try {
        const basic = await orderService.fetchOrderDetails(id);
        if (basic?.order) {
          setOrder((prev) => ({
            ...(prev || {}),
            ...basic.order,
            review: basic.order.review ?? prev?.review,
          }));
        }
      } catch {}
    }
  };

  const loadOrder = async () => {
    const { isAuthenticated: authed, authToken, customer: cust } = useCustomerStore.getState();
    if (!authed || !authToken || cust?.isGuest) {
      setOrder(null);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      // Fast path: when opening a specific order, fetch only that order instead of the full history.
      if (params.orderId) {
        await refreshTracking(params.orderId);
        return;
      }
      const res = await orderRepository.getOrderHistory();
      if (res.success && res.orders.length > 0) {
        const chosen = res.orders.find((o) => !TERMINAL_STATUSES.includes(o.status)) || res.orders[0];
        setOrder(chosen);
        if (chosen?.id) await refreshTracking(chosen.id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.orderId]);

  useEffect(() => {
    if (params.chat === '1' && order?.id) {
      setShowChatSheet(true);
    }
  }, [params.chat, order?.id]);

  // Real-time Socket.IO subscription + fallback polling ONLY while order is active.
  useEffect(() => {
    if (!order?.id) return undefined;
    const isTerminal = TERMINAL_STATUSES.includes(order.status);
    if (isTerminal) return undefined;

    joinOrderRoom(order.id);
    const onOrderEvent = (evt) => {
      if (evt?.orderId && String(evt.orderId) !== String(order.id)) return;
      refreshTracking(order.id);
    };
    const unsubUpdate = subscribeOrderSocket('order:updated', onOrderEvent);
    const unsubReady = subscribeOrderSocket('order:ready', onOrderEvent);
    const unsubCancel = subscribeOrderSocket('order:cancelled', onOrderEvent);
    const unsubReconnect = onOrderSocketReconnect(() => refreshTracking(order.id));
    const timer = setInterval(() => refreshTracking(order.id), 12000);

    return () => {
      leaveOrderRoom(order.id);
      unsubUpdate();
      unsubReady();
      unsubCancel();
      unsubReconnect();
      clearInterval(timer);
    };
  }, [order?.id, order?.status]);

  const isCod =
    String(order?.paymentMethod || tracking?.paymentMethod || '').toUpperCase() === 'COD';
  const paymentStatus = tracking?.paymentStatus || order?.paymentStatus || null;
  const rawOrderStatus = order?.status || '';
  const isPaymentFailed = rawOrderStatus === 'PAYMENT_FAILED';
  const isPendingPayment =
    !isCod &&
    !isPaymentFailed &&
    rawOrderStatus !== 'CANCELLED' &&
    rawOrderStatus !== 'REFUNDED' &&
    rawOrderStatus !== 'DELIVERED' &&
    (rawOrderStatus === 'PENDING_PAYMENT' ||
      ['PENDING', 'AUTHORIZED', 'FAILED'].includes(String(paymentStatus || '').toUpperCase()));
  const orderStatus = rawOrderStatus || (isCod ? 'CONFIRMED' : 'PENDING_PAYMENT');
  const stageIndex = stageIndexForStatus(orderStatus);
  const currentStage = STAGES[stageIndex] || STAGES[0];
  const isDelivered = orderStatus === 'DELIVERED';
  const isCancelled = orderStatus === 'CANCELLED';
  const isDeliveryFailed = orderStatus === 'DELIVERY_FAILED';
  const isTerminal = TERMINAL_STATUSES.includes(orderStatus);

  const displayOrderId = order?.displayCode || order?.id || '';
  const totalAmount = order?.totalAmount != null ? Math.round(Number(order.totalAmount)) : 0;
  const cashToCollect = tracking?.cashToCollect ?? order?.cashToCollect ?? null;
  const paymentInstrument = tracking?.paymentInstrument || order?.paymentInstrument || null;
  const paymentSummary = isCod
    ? paymentStatus === 'COLLECTED'
      ? 'Cash paid'
      : paymentStatus === 'CANCELLED'
      ? 'Cash on Delivery · Not charged'
      : `COD · Pay ₹${cashToCollect ?? totalAmount}`
    : paymentLabel({ ...order, paymentStatus, paymentInstrument });
  const cancelledText = cancellationMessage({ ...order, paymentStatus, paymentInstrument });

  const etaMinutes =
    isDelivered || isCancelled || isDeliveryFailed
      ? 0
      : tracking?.estimatedDeliveryMinutes ?? order?.estimatedDeliveryMinutes ?? null;
  const etaDetails = tracking?.etaDetails || order?.etaDetails || null;
  // Range for the active order ("30-35 min"), smoothed: changes under 2 min are not shown, never below 1 min.
  const shownEtaRef = useRef(null);
  const liveEtaRange = isDelivered || isCancelled || isDeliveryFailed
    ? null
    : rangeFrom(tracking?.etaRange ? tracking : order?.etaRange ? order : { minutes: etaMinutes });
  const shownEtaRange = liveEtaRange ? smoothRange(shownEtaRef.current, liveEtaRange) : null;
  shownEtaRef.current = shownEtaRange;
  const etaText = shownEtaRange ? formatEtaRange(shownEtaRange) : null;
  const routePayload = tracking?.route || null;
  const secondaryRoutePayload = tracking?.secondaryRoute || null;

  const primaryRouteCoords = useMemo(
    () => resolveRouteCoordinates(routePayload),
    [routePayload]
  );
  const secondaryRouteCoords = useMemo(
    () => resolveRouteCoordinates(secondaryRoutePayload),
    [secondaryRoutePayload]
  );
  const roadDistanceKm = routePayload?.distanceKm ?? etaDetails?.roadDistanceKm ?? tracking?.distanceKm ?? null;
  const gpsTimestampLabel = tracking?.lastGpsUpdatedAt
    ? new Date(tracking.lastGpsUpdatedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  const riderName = tracking?.rider?.name || order?.riderName || 'Delivery partner';
  const riderInitials =
    riderName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'DP';
  const hasAssignedRider = Boolean(tracking?.rider?.name || order?.riderName);
  const riderSubtitle = useMemo(() => {
    if (isCancelled) return 'Order cancelled';
    if (isDeliveryFailed) return 'Delivery could not be completed';
    if (!hasAssignedRider) return 'Assigning a rider…';
    if (orderStatus === 'OUT_FOR_DELIVERY') {
      return roadDistanceKm != null
        ? `${roadDistanceKm} km away · En route to you`
        : 'Out for delivery · En route';
    }
    if (etaDetails?.riderToKitchenMinutes === 0) return 'Arrived at kitchen for pickup';
    if (etaDetails?.riderToKitchenKm != null) {
      return `Heading to kitchen (${etaDetails.riderToKitchenKm} km away)`;
    }
    return 'Assigned · Heading to kitchen';
  }, [hasAssignedRider, orderStatus, roadDistanceKm, etaDetails]);

  const handleCallRider = () => {
    const phone = tracking?.rider?.phone;
    if (!phone) {
      Alert.alert('Delivery Partner', 'The rider phone number will appear once assigned.');
      return;
    }
    Linking.openURL(`tel:${String(phone).replace(/\s+/g, '')}`).catch(() => {
      Alert.alert('Rider Phone', String(phone));
    });
  };

  const handleCancelOrder = () => {
    if (!order?.id || cancelling) return;
    const executeCancel = async () => {
      setCancelling(true);
      try {
        const res = await orderService.cancelOrder(order.id, 'Cancelled by customer');
        if (res?.order) setOrder((prev) => ({ ...(prev || {}), ...res.order }));
        await refreshTracking(order.id);
      } catch (err) {
        Alert.alert(
          'Could not cancel',
          err?.statusCode === 409
            ? 'The kitchen has already started your order, so it cannot be cancelled.'
            : err?.message || 'Please try again.'
        );
      } finally {
        setCancelling(false);
      }
    };
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm('Cancel this order?')) executeCancel();
      return;
    }
    Alert.alert('Cancel order?', 'The kitchen has not accepted this order yet.', [
      { text: 'Keep order', style: 'cancel' },
      { text: 'Cancel order', style: 'destructive', onPress: executeCancel },
    ]);
  };

  const handleSubmitReview = async (payload) => {
    if (!order?.id) return;
    setSubmittingReview(true);
    try {
      const res = await orderRepository.submitOrderReview(order.id, payload);
      const serverReview = res?.review || payload;
      setOrder((prev) =>
        prev ? { ...prev, review: { ...(prev.review || {}), ...serverReview } } : prev
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  useEffect(() => {
    if (params.chat === '1') {
      setShowChatSheet(true);
    }
  }, [params.chat]);

  const handleReorder = async () => {
    if (!order?.id || reordering) return;
    setReordering(true);
    try {
      const res = await orderRepository.revalidateAndPrepareReorder(order.id);
      const itemsToAdd = res?.revalidatedItems || res?.items || [];
      if (!res?.success || itemsToAdd.length === 0) {
        const msg = res?.error || 'These items are currently unavailable.';
        if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') {
          window.alert(msg);
        } else {
          Alert.alert('Unavailable', msg);
        }
        return;
      }
      const cartStore = useCartStore.getState();
      cartStore.clearCart();
      const targetKitchenId = res?.kitchenId || order.kitchenId || order.kitchen?.id || null;
      itemsToAdd.forEach((entry) => {
        cartStore.addItem(
          entry.product,
          entry.quantity || 1,
          entry.kitchenId || targetKitchenId,
          entry.customizations?.length ? entry.customizations : [],
          entry.unitPrice
        );
      });
      router.push('/cart');
    } catch (err) {
      const msg = err?.message || 'Could not reorder items right now.';
      if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') {
        window.alert(msg);
      } else {
        Alert.alert('Reorder Failed', msg);
      }
    } finally {
      setReordering(false);
    }
  };

  const canCancel = orderStatus === 'CONFIRMED' || orderStatus === 'PENDING_PAYMENT';
  const deliveryOtp = tracking?.deliveryCode || null;
  const routeBadgeText =
    routePayload?.status === 'STALE'
      ? 'Last known route (stale)'
      : routePayload?.status === 'UNAVAILABLE'
      ? 'Route unavailable'
      : roadDistanceKm != null
      ? `${roadDistanceKm} km road${etaText ? ` · ${etaText}` : ''}`
      : 'Calculating road route…';

  if (loading) {
    return (
      <View style={[styles.root, { paddingTop: isMobileViewport ? insets.top : 0 }]}>
        <StatusBar style="dark" backgroundColor="#FFFFFF" />
        <OrderTrackingSkeleton />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={[styles.root, styles.centerContainer]}>
        <EmptyState
          title="Order Not Found"
          description="Select an active or completed order from your order history."
          actionLabel="View Orders"
          onAction={() => router.replace('/orders')}
        />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" translucent={false} backgroundColor="#FFFFFF" />
      {!isMobileViewport && <DesktopHeader maxWidth={1280} />}

      <View
        style={[
          styles.viewportContainer,
          isMobileViewport ? styles.mobileFrame : styles.desktopFrame,
        ]}
      >
        {/* Top Navigation Bar */}
        <View
          style={[
            styles.headerBar,
            isMobileViewport && { paddingTop: Math.max(insets.top + 8, 12) },
          ]}
        >
          <Pressable
            onPress={handleBackNavigation}
            style={styles.backButton}
            hitSlop={12}
            accessibilityLabel={params.fromCheckout === '1' ? 'Back to Home' : 'Back to Orders'}
          >
            <AppIcon name="arrow-left" size={20} color={colors.primary} />
          </Pressable>

          <AppText variant="h3" weight="heavy" color="#111827" style={styles.headerTitle}>
            {isDelivered
              ? 'Order Completed'
              : isPendingPayment
              ? 'Payment Pending'
              : isPaymentFailed
              ? 'Payment Failed'
              : 'Order Tracking'}
          </AppText>

          <Pressable
            onPress={() => router.push('/orders')}
            hitSlop={8}
            style={styles.allOrdersBtn}
          >
            <AppText variant="tiny" weight="heavy" color={colors.primary}>
              All Orders
            </AppText>
          </Pressable>
        </View>

        {isDelivered ? (
          <OrderDeliveredView
            order={order}
            tracking={tracking}
            paymentSummary={paymentSummary}
            riderName={riderName}
            riderInitials={riderInitials}
            reordering={reordering}
            onSubmitReview={handleSubmitReview}
            onOpenSummary={() => setShowSummarySheet(true)}
            onOpenFoodReview={() => setShowFoodReviewSheet(true)}
            onOpenRiderReview={() => setShowRiderReviewSheet(true)}
            onReorder={handleReorder}
            onHelp={() => router.push('/support')}
            onBackHome={() => router.replace('/home')}
          />
        ) : (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Compact Status Header */}
            <View style={styles.statusHeroRow}>
              <View
                style={[
                  styles.statusIconCircle,
                  (isPendingPayment || isPaymentFailed || isCancelled || isDeliveryFailed) && {
                    backgroundColor: isPendingPayment ? '#FEF3C7' : '#FEF2F2',
                  },
                ]}
              >
                <AppIcon
                  name={
                    isCancelled || isDeliveryFailed
                      ? 'x-circle'
                      : isPendingPayment
                      ? 'clock'
                      : isPaymentFailed
                      ? 'alert-circle'
                      : currentStage.icon
                  }
                  size={22}
                  color={isPaymentFailed || isCancelled || isDeliveryFailed ? '#DC2626' : isPendingPayment ? '#B45309' : colors.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="h2" weight="heavy" color="#111827" numberOfLines={1}>
                  {isCancelled
                    ? 'Order Cancelled'
                    : isDeliveryFailed
                    ? 'Delivery Issue'
                    : isPaymentFailed
                    ? 'Payment Not Completed'
                    : isPendingPayment
                    ? 'Awaiting Payment Confirmation'
                    : currentStage.fullTitle}
                </AppText>
                <AppText variant="caption" color="#475569" numberOfLines={3}>
                  {isCancelled
                    ? cancelledText
                    : isPaymentFailed
                    ? 'Your order was not sent to the kitchen. Retry payment to confirm it.'
                    : isPendingPayment
                    ? 'Complete payment to confirm your order. The kitchen will receive it only after payment is verified.'
                    : currentStage.subtitle}
                </AppText>
                <View style={styles.orderTagPill}>
                  <AppText variant="tiny" weight="bold" color="#334155">
                    Order #{displayOrderId} · ₹{totalAmount} ({paymentSummary})
                  </AppText>
                </View>
              </View>
            </View>

            {/* Unpaid Online Order Action Card (blocks fake confirmation) */}
            {(isPendingPayment || isPaymentFailed) && (
              <View style={styles.pendingPayCard}>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/payment-pending',
                      params: { orderId: order.id },
                    })
                  }
                  style={({ pressed }) => [styles.pendingPayPrimaryBtn, pressed && { opacity: 0.9 }]}
                >
                  <AppText variant="bodySmall" weight="bold" color="#FFFFFF">
                    {isPaymentFailed ? 'Retry Payment' : 'Check / Complete Payment'}
                  </AppText>
                </Pressable>
                <Pressable
                  onPress={() => refreshTracking(order.id)}
                  style={({ pressed }) => [styles.pendingPaySecondaryBtn, pressed && { opacity: 0.85 }]}
                >
                  <AppText variant="bodySmall" weight="bold" color={colors.primary}>
                    Refresh Status
                  </AppText>
                </Pressable>
                {canCancel && (
                  <Pressable
                    onPress={handleCancelOrder}
                    disabled={cancelling}
                    style={{ alignSelf: 'center', marginTop: 4 }}
                  >
                    <AppText variant="caption" weight="semibold" color="#DC2626">
                      {cancelling ? 'Cancelling...' : 'Cancel Unpaid Order'}
                    </AppText>
                  </Pressable>
                )}
              </View>
            )}

            {/* Primary Road-Based Live Map Card */}
            {!isTerminal && !isPendingPayment && !isPaymentFailed && (
              <View style={styles.mapCard}>
                <View style={styles.mapCardHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <AppIcon name="map-pin" size={14} color={colors.primary} />
                    <AppText variant="bodySmall" weight="heavy" color="#111827">
                      Live Tracking
                    </AppText>
                    {gpsTimestampLabel && (
                      <View style={styles.liveGpsPill}>
                        <View style={styles.liveDot} />
                        <AppText variant="tiny" weight="bold" color={colors.primary}>
                          Live GPS · {gpsTimestampLabel}
                        </AppText>
                      </View>
                    )}
                  </View>

                  <View style={styles.etaPill}>
                    <AppIcon name="clock" size={12} color="#FFFFFF" />
                    <AppText variant="tiny" weight="heavy" color="#FFFFFF" style={{ marginLeft: 4 }}>
                      {etaText ? `ETA ${etaText}` : 'Calculating ETA…'}
                    </AppText>
                  </View>
                </View>

                <View style={styles.mapFrame}>
                  <LiveTrackingMap
                    kitchenCoords={tracking?.kitchenLocation || order?.kitchen}
                    deliveryCoords={tracking?.deliveryLocation || order?.deliveryAddressDetails}
                    riderCoords={tracking?.riderLocation}
                    primaryRouteCoords={primaryRouteCoords}
                    secondaryRouteCoords={secondaryRouteCoords}
                    routeStatus={routePayload?.status || 'OK'}
                    isDelivered={isDelivered}
                    isEnRoute={orderStatus === 'OUT_FOR_DELIVERY'}
                    riderName={riderName}
                    kitchenName={order?.kitchenName || 'Macra Kitchen'}
                    recenterTrigger={recenterTrigger}
                    height={216}
                  />

                  <View style={styles.mapOverlayBottom} pointerEvents="box-none">
                    <View style={styles.routeStatPill}>
                      <AppIcon name="navigation" size={12} color={colors.primary} />
                      <AppText variant="tiny" weight="heavy" color="#111827" style={{ marginLeft: 5 }}>
                        {routeBadgeText}
                      </AppText>
                    </View>
                    <Pressable
                      onPress={() => setRecenterTrigger((c) => c + 1)}
                      style={styles.recenterBtn}
                      hitSlop={8}
                      accessibilityLabel="Recenter live tracking map"
                    >
                      <AppIcon name="crosshair" size={16} color={colors.primary} />
                    </Pressable>
                  </View>
                </View>

                {/* Responsive Compact Horizontal Progress Indicator */}
                <View style={styles.progressSection}>
                  <View style={styles.progressStepsRow}>
                    {STAGES.map((st, idx) => {
                      const done = idx < stageIndex || (idx === stageIndex && isDelivered);
                      const active = idx === stageIndex && !isDelivered && !isCancelled;
                      return (
                        <View key={st.key} style={styles.stepItem}>
                          <View style={styles.stepIndicatorRow}>
                            <View
                              style={[
                                styles.stepDot,
                                done && styles.stepDotDone,
                                active && styles.stepDotActive,
                              ]}
                            >
                              {done ? (
                                <AppIcon name="check" size={10} color="#FFFFFF" strokeWidth={3} />
                              ) : active ? (
                                <View style={styles.stepInnerDot} />
                              ) : null}
                            </View>
                            {idx < STAGES.length - 1 && (
                              <View
                                style={[
                                  styles.stepConnector,
                                  idx < stageIndex && styles.stepConnectorDone,
                                ]}
                              />
                            )}
                          </View>
                          <AppText
                            variant="tiny"
                            weight={active || done ? 'heavy' : 'medium'}
                            color={active ? colors.primary : done ? '#111827' : '#94A3B8'}
                            numberOfLines={1}
                            style={styles.stepLabel}
                          >
                            {st.shortLabel}
                          </AppText>
                        </View>
                      );
                    })}
                  </View>

                  <Pressable
                    onPress={() => setShowTimelineDetails((v) => !v)}
                    style={styles.timelineToggleBtn}
                  >
                    <AppText variant="tiny" weight="bold" color="#64748B">
                      {showTimelineDetails ? 'Hide timestamps' : 'View detailed timeline'}
                    </AppText>
                    <AppIcon
                      name={showTimelineDetails ? 'chevron-up' : 'chevron-down'}
                      size={13}
                      color="#64748B"
                    />
                  </Pressable>

                  {showTimelineDetails && Array.isArray(tracking?.steps) && (
                    <View style={styles.timelineAccordion}>
                      {tracking.steps.map((step) => (
                        <View key={step.key} style={styles.timelineRow}>
                          <AppText
                            variant="tiny"
                            weight={step.done ? 'bold' : 'medium'}
                            color={step.done ? '#111827' : '#94A3B8'}
                          >
                            {step.label}
                          </AppText>
                          <AppText variant="tiny" color="#64748B">
                            {step.time
                              ? new Date(step.time).toLocaleTimeString([], {
                                  hour: 'numeric',
                                  minute: '2-digit',
                                })
                              : step.done
                              ? 'Done'
                              : 'Pending'}
                          </AppText>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* Compact Rider Card (hidden for cancelled/failed/unpaid orders) */}
            {!isCancelled && !isDeliveryFailed && !isPendingPayment && !isPaymentFailed && (
            <View style={styles.riderCard}>
              <View style={styles.riderTopRow}>
                <View style={styles.riderAvatar}>
                  <AppText variant="bodySmall" weight="heavy" color={colors.primary}>
                    {riderInitials}
                  </AppText>
                </View>
                <View style={{ flex: 1 }}>
                  <AppText variant="bodySmall" weight="heavy" color="#111827">
                    {hasAssignedRider ? riderName : 'Your Rider'}
                  </AppText>
                  <AppText variant="caption" color="#475569" numberOfLines={1}>
                    {riderSubtitle}
                  </AppText>
                </View>
                <Pressable onPress={handleCallRider} style={styles.riderActionBtn} hitSlop={8}>
                  <AppIcon name="phone" size={16} color={colors.primary} />
                </Pressable>
                <Pressable
                  onPress={() => setShowChatSheet(true)}
                  style={styles.riderActionBtn}
                  hitSlop={8}
                >
                  <AppIcon name="message-square" size={16} color={colors.primary} />
                </Pressable>
              </View>

              {!hasAssignedRider && !isTerminal && (
                <View style={styles.chatNoticeRow}>
                  <AppIcon name="truck" size={13} color={colors.primary} />
                  <AppText variant="tiny" color="#475569" style={{ marginLeft: 8, flex: 1 }}>
                    You can message your rider once a delivery partner is assigned.
                  </AppText>
                </View>
              )}
            </View>
            )}

            {/* Prominent Delivery PIN Card */}
            {!isCancelled && !isDeliveryFailed && !isPendingPayment && !isPaymentFailed && deliveryOtp && (
              <View style={styles.pinCard} accessibilityLabel={`Delivery PIN ${deliveryOtp}`}>
                <View style={styles.pinIconWrap}>
                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M12 2.5L4.5 5.8v5.7c0 4.7 3.2 9 7.5 10.2 4.3-1.2 7.5-5.5 7.5-10.2V5.8L12 2.5z"
                      stroke="#0B874B"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <Path
                      d="M9 12.2l2.1 2.1 4.2-4.4"
                      stroke="#0B874B"
                      strokeWidth={2.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </View>
                <View style={styles.pinDivider} />
                <View style={styles.pinTextWrap}>
                  <AppText variant="body" weight="bold" color="#0F172A">
                    Delivery PIN
                  </AppText>
                  <AppText variant="caption" color="#475569" style={{ marginTop: 1 }}>
                    Share only when your order arrives.
                  </AppText>
                </View>
                <AppText style={styles.pinCodeText} weight="bold">
                  {deliveryOtp}
                </AppText>
              </View>
            )}

            {/* Compact Support Action */}
            <View style={styles.bottomLinksRow}>
              <Pressable onPress={() => router.push('/support')} style={[styles.supportPill, { flex: 1 }]}>
                <AppIcon name="help-circle" size={14} color="#475569" />
                <AppText variant="caption" weight="bold" color="#475569" style={{ marginLeft: 6 }}>
                  Help & Support
                </AppText>
              </Pressable>
            </View>
          </ScrollView>
        )}

        {/* Collapsible Pinned Order Summary Footer (Always on Active Tracking) */}
        <OrderSummarySheet
          order={order}
          tracking={tracking}
          paymentSummary={paymentSummary}
          visible={showSummarySheet}
          showCollapsedBar={!isDelivered}
          onOpen={() => setShowSummarySheet(true)}
          onClose={() => setShowSummarySheet(false)}
        />
      </View>

      {/* Independent Bottom Sheets */}
      <RiderChatSheet
        visible={showChatSheet}
        order={order}
        riderAssigned={hasAssignedRider}
        riderName={riderName}
        riderSubtitle={riderSubtitle}
        onCallRider={handleCallRider}
        onClose={() => setShowChatSheet(false)}
      />

      <FoodReviewSheet
        visible={showFoodReviewSheet}
        order={order}
        existingReview={order?.review}
        submitting={submittingReview}
        onClose={() => setShowFoodReviewSheet(false)}
        onSubmit={handleSubmitReview}
      />

      <RiderReviewSheet
        visible={showRiderReviewSheet}
        riderName={riderName}
        riderInitials={riderInitials}
        existingReview={order?.review}
        submitting={submittingReview}
        onClose={() => setShowRiderReviewSheet(false)}
        onSubmit={handleSubmitReview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  centerContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewportContainer: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    backgroundColor: '#F8FAFC',
  },
  mobileFrame: {
    width: '100%',
  },
  desktopFrame: {
    maxWidth: 520,
    marginVertical: 16,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.elevated,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF1F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...fontMetrics('bodyLarge'),
  },
  allOrdersBtn: {
    backgroundColor: '#FFF1F6',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 24,
    gap: 12,
  },
  statusHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...shadows.subtle,
  },
  statusIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFF1F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderTagPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#F1F5F9',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 6,
  },
  pendingPayCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FCE1EE',
    gap: 10,
    ...shadows.subtle,
  },
  pendingPayPrimaryBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingPaySecondaryBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFF5F9',
    borderWidth: 1,
    borderColor: '#FFCAE4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...shadows.card,
  },
  mapCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    flexWrap: 'wrap',
    gap: 6,
  },
  liveGpsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF1F6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  etaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  mapFrame: {
    position: 'relative',
    borderRadius: 14,
    overflow: 'hidden',
  },
  mapOverlayBottom: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  routeStatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.94)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    ...shadows.subtle,
  },
  recenterBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.96)',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.subtle,
  },
  progressSection: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  progressStepsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  stepItem: {
    flex: 1,
    alignItems: 'center',
  },
  stepIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'center',
    position: 'relative',
  },
  stepDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  stepDotDone: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  stepDotActive: {
    borderColor: colors.primary,
    backgroundColor: '#FFF1F6',
  },
  stepInnerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  stepConnector: {
    position: 'absolute',
    left: '50%',
    right: '-50%',
    height: 2,
    backgroundColor: '#E2E8F0',
    zIndex: 1,
  },
  stepConnectorDone: {
    backgroundColor: colors.primary,
  },
  stepLabel: {
    marginTop: 5,
    ...fontMetrics('micro'),
    textAlign: 'center',
  },
  timelineToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: 10,
    paddingVertical: 4,
  },
  timelineAccordion: {
    marginTop: 6,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    gap: 6,
  },
  timelineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  riderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...shadows.subtle,
    gap: 10,
  },
  riderTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  riderAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF1F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  riderActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF1F6',
    borderWidth: 1,
    borderColor: '#FBCFE8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E6F8EE',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#C6EED8',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  pinIconWrap: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pinDivider: {
    width: 1,
    height: 36,
    backgroundColor: '#BBE8D0',
    marginHorizontal: 12,
  },
  pinTextWrap: {
    flex: 1,
    minWidth: 0,
    paddingRight: 10,
  },
  pinCodeText: {
    ...fontStyle('display', 800),
    color: '#0B874B',
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  chatNoticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF1F6',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  bottomLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  supportPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cancelPill: {
    backgroundColor: '#FEF2F2',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
});
