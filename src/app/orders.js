/**
 * Macra Food — My Orders Screen (Past Orders & Meal History)
 * Source: Macra Design System (Figma Style Guide Aligned)
 *
 * Features:
 * - Circular back button aligned to top-left
 * - Clear active order banner pointing directly to dedicated Live Tracking (/order-tracking)
 * - Focused Past Orders list with itemized meals, reorder with live price check, and receipts
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable, ScrollView, Alert, Modal, TextInput, Platform, Image } from 'react-native';
import { TERMINAL_ORDER_STATUSES, isLiveOrder, orderStatusLabel, paymentLabel } from '../utils/orderPayment';
import { useRouter } from 'expo-router';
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
import { ListScreenSkeleton } from '../components/common/Skeletons';
import orderRepository from '../repositories/orderRepository';
import useCartStore from '../store/useCartStore';
import useCustomerStore from '../store/useCustomerStore';
import { fontMetrics } from '../theme/typography';

const FILTERS = [
  { id: 'ALL', label: 'All Orders' },
  { id: 'DELIVERED', label: 'Delivered' },
];

const FOOD_COMPLIMENTS = [
  'Fresh & Hot',
  'Delicious Taste',
  'High Protein',
  'Perfect Macros',
  'Neatly Packed',
  'Generous Portion',
];

const getRatingSentiment = (rating) => {
  if (!rating || rating === 0) return 'Tap a star to rate your order';
  switch (rating) {
    case 5:
      return "We're glad you loved it!";
    case 4:
      return 'Great! Thanks for rating';
    case 3:
      return 'Good — tell us what can be better';
    case 2:
      return 'Sorry it fell short';
    case 1:
      return "We're sorry — tell us what went wrong";
    default:
      return '';
  }
};

const getRiderSentiment = (rating) => {
  if (!rating || rating === 0) return 'Tap a star to rate delivery partner (1-5)';
  switch (rating) {
    case 5:
      return '5.0 / 5 · Excellent! Fast, polite & on-time';
    case 4:
      return '4.0 / 5 · Great delivery service';
    case 3:
      return '3.0 / 5 · Delivery was fine';
    case 2:
      return '2.0 / 5 · Delayed or issues';
    case 1:
      return '1.0 / 5 · Poor delivery experience';
    default:
      return '';
  }
};

export default function OrdersScreen() {
  const router = useRouter();
  const { addItem } = useCartStore();
  const { isAuthenticated, authToken, customer } = useCustomerStore();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [reorderingId, setReorderingId] = useState(null);

  const formatOrderPlacedAt = (dateValue) => {
    if (!dateValue) return 'Recently';
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return 'Recently';
    const day = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
    return `${day}, ${time}`;
  };

  const formatMoney = (val) => {
    const num = Number(val || 0);
    return num % 1 === 0 ? num.toFixed(0) : num.toFixed(2);
  };

  // Review Modal State (Empty stars by default: 0, separate submit states)
  const [ratingModalOrder, setRatingModalOrder] = useState(null);
  const [modalFoodRating, setModalFoodRating] = useState(0);
  const [modalRiderRating, setModalRiderRating] = useState(0);
  const [modalFoodTags, setModalFoodTags] = useState([]);
  const [modalComment, setModalComment] = useState('');
  const [modalFoodSubmitted, setModalFoodSubmitted] = useState(false);
  const [modalRiderSubmitted, setModalRiderSubmitted] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [modalFeedback, setModalFeedback] = useState(null);
  const [feedbackViewOrder, setFeedbackViewOrder] = useState(null);
  const [pendingRatings, setPendingRatings] = useState({}); // { [orderId]: 1..5 }

  useEffect(() => {
    loadOrders();
  }, [isAuthenticated, authToken]);

  const loadOrders = async () => {
    if (!isAuthenticated || !authToken || customer?.isGuest) {
      setOrders([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await orderRepository.getOrderHistory();
      if (res.success) {
        setOrders(res.orders);
      }
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReviewModal = (order, initialStar = 0) => {
    setModalFeedback(null);
    setRatingModalOrder(order);
    if (order.review) {
      setModalFoodRating(order.review.foodRating || 0);
      setModalRiderRating(order.review.riderRating || 0);
      setModalFoodTags(order.review.foodTags || []);
      setModalComment(order.review.feedbackMessage || '');
      setModalFoodSubmitted(Boolean(order.review.foodSubmitted || (order.review.foodRating > 0)));
      setModalRiderSubmitted(Boolean(order.review.riderSubmitted || (order.review.riderRating > 0)));
    } else {
      setModalFoodRating(initialStar);
      setModalRiderRating(0); // Empty by default
      setModalFoodTags([]);
      setModalComment('');
      setModalFoodSubmitted(false);
      setModalRiderSubmitted(false);
    }
  };

  const handleToggleModalFoodTag = (tag) => {
    if (modalFoodTags.includes(tag)) {
      setModalFoodTags(modalFoodTags.filter((t) => t !== tag));
    } else {
      setModalFoodTags([...modalFoodTags, tag]);
    }
  };

  const handleSubmitModalFoodReview = async () => {
    if (!ratingModalOrder || submittingReview) return;
    if (modalFoodRating === 0) {
      setModalFeedback({ type: 'error', text: 'Please tap the stars to rate your food before submitting.' });
      if (Platform.OS !== 'web') Alert.alert('Rating Required', 'Please tap on the stars to rate your food before submitting.');
      return;
    }
    try {
      setSubmittingReview(true);
      setModalFeedback(null);
      const reviewPayload = {
        foodRating: modalFoodRating,
        foodTags: modalFoodTags,
        feedbackMessage: modalComment,
        foodSubmitted: true,
      };
      const res = await orderRepository.submitOrderReview(ratingModalOrder.id, reviewPayload);
      const mergedReview = {
        ...(ratingModalOrder.review || {}),
        ...(res?.review || reviewPayload),
        reviewedAt: res?.review?.updatedAt || new Date().toISOString(),
      };

      setRatingModalOrder((prev) => (prev ? { ...prev, review: mergedReview } : prev));
      setOrders((prev) =>
        prev.map((o) => (o.id === ratingModalOrder.id ? { ...o, review: mergedReview } : o))
      );
      setPendingRatings((prev) => {
        const next = { ...prev };
        delete next[ratingModalOrder.id];
        return next;
      });
      setModalFoodSubmitted(true);
      setModalFeedback({ type: 'success', text: `Food review saved (${modalFoodRating}/5 stars).` });
      if (Platform.OS !== 'web') {
        Alert.alert('Food Review Submitted!', `Thank you! You rated the food ${modalFoodRating} stars.`);
      }
    } catch (e) {
      const msg = e?.message || 'Unable to submit review. Please try again.';
      setModalFeedback({ type: 'error', text: msg });
      if (Platform.OS !== 'web') Alert.alert('Error', msg);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleSubmitModalRiderReview = async () => {
    if (!ratingModalOrder || submittingReview) return;
    if (modalRiderRating === 0) {
      setModalFeedback({ type: 'error', text: 'Please tap the stars to rate your delivery partner before submitting.' });
      if (Platform.OS !== 'web') Alert.alert('Rating Required', 'Please tap on the stars to rate your delivery partner before submitting.');
      return;
    }
    try {
      setSubmittingReview(true);
      setModalFeedback(null);
      const reviewPayload = {
        riderRating: modalRiderRating,
        riderName: ratingModalOrder.riderName || undefined,
        riderSubmitted: true,
      };
      const res = await orderRepository.submitOrderReview(ratingModalOrder.id, reviewPayload);
      const mergedReview = {
        ...(ratingModalOrder.review || {}),
        ...(res?.review || reviewPayload),
        reviewedAt: res?.review?.updatedAt || new Date().toISOString(),
      };

      setRatingModalOrder((prev) => (prev ? { ...prev, review: mergedReview } : prev));
      setOrders((prev) =>
        prev.map((o) => (o.id === ratingModalOrder.id ? { ...o, review: mergedReview } : o))
      );
      setModalRiderSubmitted(true);
      setModalFeedback({ type: 'success', text: `Rider rating saved (${modalRiderRating}/5 stars).` });
      if (Platform.OS !== 'web') {
        Alert.alert('Rider Rating Submitted!', `Thank you! You rated ${ratingModalOrder.riderName || 'your delivery partner'} ${modalRiderRating} stars.`);
      }
    } catch (e) {
      const msg = e?.message || 'Unable to submit review. Please try again.';
      setModalFeedback({ type: 'error', text: msg });
      if (Platform.OS !== 'web') Alert.alert('Error', msg);
    } finally {
      setSubmittingReview(false);
    }
  };

  // Identify active order if currently in progress
  const activeOrder = orders.find((o) => isLiveOrder(o));

  // Past orders list (filtered by tab + live search query)
  const pastOrders = orders.filter((o) => {
    const matchesTab =
      activeFilter === 'DELIVERED'
        ? o.status === 'DELIVERED'
        : TERMINAL_ORDER_STATUSES.includes(o.status);
    if (!matchesTab) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const code = String(o.displayCode || o.orderCode || o.id || '').toLowerCase();
    const dishMatch = (o.items || []).some((it) => String(it.name || '').toLowerCase().includes(q));
    return code.includes(q) || dishMatch;
  });

  const handleReorder = async (order) => {
    setReorderingId(order.id);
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

      useCartStore.getState().clearCart();
      const targetKitchenId = res?.kitchenId || order.kitchenId || order.kitchen?.id || null;
      itemsToAdd.forEach((item) => {
        // addItem(product, quantity, kitchenId, customizations, unitPrice)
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
          'Some dish or customization prices have changed since your last order. Current menu rates have been applied.',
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
      setReorderingId(null);
    }
  };

  return (
    <ScreenContainer scrollable safeArea contentContainerStyle={styles.container}>
      {/* Clean Top Header — "Your Orders" centered */}
      <View style={styles.header}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.push('/home'))}
          style={styles.backBtn}
          hitSlop={10}
          accessibilityLabel="Go back"
        >
          <AppIcon name="arrow-left" size={18} color={colors.forest} />
        </Pressable>

        <View style={styles.headerTitleWrap}>
          <AppText variant="h3" weight="heavy" color={colors.forest} align="center">
            Your Orders
          </AppText>
        </View>

        <Pressable
          onPress={loadOrders}
          hitSlop={8}
          style={styles.refreshBtn}
          accessibilityLabel="Refresh orders"
        >
          <AppIcon name="refresh" size={15} color={colors.forest} />
        </Pressable>
      </View>

      {/* Search by dish or order ID */}
      <View style={styles.searchBar}>
        <AppIcon name="search" size={16} color={colors.muted} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by dish or order ID"
          placeholderTextColor={colors.muted}
          style={styles.searchInput}
          returnKeyType="search"
        />
        {searchQuery ? (
          <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
            <AppIcon name="x" size={14} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      {/* Prominent Active Order Banner (routes directly to dedicated live tracking) */}
      {activeOrder && (
        <View style={styles.activeOrderCard}>
          <View style={styles.activeOrderInfo}>
            <View style={styles.liveTagRow}>
              <View style={styles.liveDot} />
              <AppText variant="tiny" weight="heavy" color={colors.terracotta}>
                ORDER IN PROGRESS
              </AppText>
            </View>

            <AppText variant="body" weight="heavy" color={colors.forest} style={{ marginTop: 2 }}>
              {activeOrder.displayCode || activeOrder.orderCode || activeOrder.id}
            </AppText>

            <AppText variant="caption" color={colors.muted}>
              {activeOrder.status === 'OUT_FOR_DELIVERY'
                ? 'Rider picked up and on the way'
                : activeOrder.status === 'READY_FOR_PICKUP'
                ? 'Packed and waiting for your rider'
                : activeOrder.status === 'CONFIRMED'
                ? 'Waiting for the kitchen to accept'
                : 'Kitchen is freshly preparing your meal'}
              {activeOrder.estimatedDeliveryMinutes != null ? ` · ~${activeOrder.estimatedDeliveryMinutes} mins` : ''}
            </AppText>
          </View>

          <Pressable
            onPress={() => router.push({ pathname: '/order-tracking', params: { orderId: activeOrder.id } })}
            style={({ pressed }) => [
              styles.trackLiveBtn,
              pressed && { opacity: 0.88, transform: [{ scale: 0.98 }] },
            ]}
          >
            <AppText variant="bodySmall" weight="bold" color="#FFFFFF">
              Track Live →
            </AppText>
          </Pressable>
        </View>
      )}

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        {FILTERS.map((f) => {
          const isSelected = activeFilter === f.id;
          return (
            <Pressable
              key={f.id}
              onPress={() => setActiveFilter(f.id)}
              style={[styles.filterChip, isSelected && styles.filterChipActive]}
            >
              <AppText
                variant="caption"
                weight={isSelected ? 'heavy' : 'medium'}
                color={isSelected ? '#FFFFFF' : colors.body}
              >
                {f.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {/* Orders List */}
      {loading ? (
        <ListScreenSkeleton rows={4} />
      ) : pastOrders.length === 0 ? (
        <EmptyState
          title="No Past Orders"
          message="You don't have any completed past orders yet. Explore our precision nutrition menu."
          iconName="package"
          actionTitle="Explore Menu"
          onAction={() => router.replace('/home')}
        />
      ) : (
        <View style={styles.list}>
          {pastOrders.map((order) => {
            const isDelivered = order.status === 'DELIVERED';
            const firstItem = order.items?.[0] || null;
            const dishImage = firstItem?.image || firstItem?.imageUrl || null;
            const primaryDishName =
              firstItem?.name || `Order #${order.displayCode || order.orderCode || order.id}`;
            const orderCode = order.displayCode || order.orderCode || order.id;

            return (
              <View key={order.id} style={styles.orderCard}>
                {/* Dish Header Row (dish image + name + View menu link) */}
                <View style={styles.dishCardHeader}>
                  {dishImage ? (
                    <Image source={{ uri: dishImage }} style={styles.dishThumb} resizeMode="cover" />
                  ) : (
                    <View style={[styles.dishThumb, styles.dishThumbFallback]}>
                      <AppIcon name="shopping-bag" size={20} color={colors.accent} />
                    </View>
                  )}

                  <View style={{ flex: 1, marginLeft: spacing.sm + 2 }}>
                    <AppText variant="body" weight="heavy" color={colors.textPrimary} numberOfLines={1}>
                      {primaryDishName}
                    </AppText>
                    <AppText variant="caption" color={colors.muted} numberOfLines={1}>
                      #{orderCode}
                    </AppText>
                    <Pressable
                      onPress={() => router.push('/home')}
                      style={styles.viewMenuLink}
                      hitSlop={6}
                    >
                      <AppText variant="caption" weight="bold" color={colors.accent}>
                        View menu
                      </AppText>
                      <AppIcon name="chevron-right" size={12} color={colors.accent} />
                    </Pressable>
                  </View>
                </View>

                {/* Itemized Dishes List */}
                <View style={styles.itemsSummary}>
                  {order.items?.map((item, idx) => (
                    <View key={idx} style={styles.itemSummaryRow}>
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
                        {item.customizations?.length > 0 ? (
                          <AppText variant="caption" color={colors.muted} numberOfLines={1}>
                            {item.customizations.map((c) => c.name).join(', ')}
                          </AppText>
                        ) : null}
                      </View>
                    </View>
                  ))}
                </View>

                <View style={styles.dashedDivider} />

                {/* Tappable Order Placed & Price Row → Opens Order Details */}
                <Pressable
                  onPress={() => router.push({ pathname: '/order-details', params: { orderId: order.id } })}
                  style={({ pressed }) => [styles.metaPriceRow, pressed && { opacity: 0.72 }]}
                  accessibilityRole="button"
                  accessibilityLabel={`View details for order ${orderCode}`}
                >
                  <View style={{ flex: 1, paddingRight: spacing.sm }}>
                    <AppText variant="caption" color={colors.muted}>
                      Order placed on {formatOrderPlacedAt(order.createdAt)}
                    </AppText>
                    <AppText
                      variant="caption"
                      weight="bold"
                      color={isDelivered ? colors.success : colors.error}
                      style={{ marginTop: 2 }}
                    >
                      {orderStatusLabel(order.status)}
                    </AppText>
                  </View>

                  <View style={styles.priceChevronWrap}>
                    <AppText variant="body" weight="heavy" color={colors.textPrimary}>
                      ₹{formatMoney(order.totalAmount || 0)}
                    </AppText>
                    <AppIcon name="chevron-right" size={16} color={colors.muted} />
                  </View>
                </Pressable>

                {/* Card Footer: Rate Stars + Reorder (no Track button) */}
                <View style={styles.cardFooter}>
                  {isDelivered ? (
                    order.review ? (
                      <View>
                        <View style={styles.ratedInlineWrap}>
                          <AppText variant="body" weight="bold" color={colors.forest}>
                            You rated {order.review.overallRating ?? order.review.foodRating ?? '-'}
                          </AppText>
                          <AppIcon
                            name="star"
                            size={15}
                            color="#F5C542"
                            fill="#F5C542"
                            style={{ marginLeft: 4 }}
                          />
                        </View>
                        <Pressable
                          onPress={() => setFeedbackViewOrder(order)}
                          style={styles.feedbackLinkRow}
                          hitSlop={6}
                        >
                          <AppText variant="caption" weight="bold" color={colors.accent}>
                            View your feedback
                          </AppText>
                          <AppIcon name="chevron-right" size={12} color={colors.accent} />
                        </Pressable>
                      </View>
                    ) : (
                      <View>
                        <View style={styles.rateStarsInline}>
                          <AppText variant="body" weight="bold" color={colors.forest} style={{ marginRight: 6 }}>
                            Rate
                          </AppText>
                          {[1, 2, 3, 4, 5].map((star) => {
                            const selectedForOrder = pendingRatings[order.id] || 0;
                            const isFilled = star <= selectedForOrder;
                            return (
                              <Pressable
                                key={star}
                                onPress={() => {
                                  setPendingRatings((prev) => ({ ...prev, [order.id]: star }));
                                  handleOpenReviewModal(order, star);
                                }}
                                style={styles.quickStarTouch}
                                hitSlop={4}
                              >
                                <AppIcon
                                  name="star"
                                  size={19}
                                  color={isFilled ? '#E2B93B' : '#CBD5E1'}
                                  fill={isFilled ? '#F5C542' : 'none'}
                                />
                              </Pressable>
                            );
                          })}
                        </View>
                        <Pressable
                          onPress={() => handleOpenReviewModal(order, pendingRatings[order.id] || 0)}
                          style={styles.feedbackLinkRow}
                          hitSlop={6}
                        >
                          <AppText variant="caption" weight="bold" color={colors.accent}>
                            Share more feedback
                          </AppText>
                          <AppIcon name="chevron-right" size={12} color={colors.accent} />
                        </Pressable>
                      </View>
                    )
                  ) : (
                    <View />
                  )}

                  <Pressable
                    onPress={() => handleReorder(order)}
                    disabled={reorderingId === order.id}
                    style={({ pressed }) => [
                      styles.reorderBtn,
                      pressed && { opacity: 0.88, transform: [{ scale: 0.98 }] },
                    ]}
                  >
                    <AppIcon name="refresh" size={13} color="#FFFFFF" />
                    <AppText variant="bodySmall" weight="bold" color="#FFFFFF" style={{ marginLeft: 5 }}>
                      {reorderingId === order.id ? 'Adding...' : 'Reorder'}
                    </AppText>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Real-time Order Review Modal BottomSheet */}
      <Modal
        visible={!!ratingModalOrder}
        transparent
        animationType="slide"
        onRequestClose={() => setRatingModalOrder(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setRatingModalOrder(null)} />
          <View style={styles.modalContent}>
            <View style={styles.sheetHandle} />

            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <AppText variant="h3" weight="heavy" color="#0F172A">
                  Rate Food & Delivery
                </AppText>
                <AppText variant="tiny" color="#64748B">
                  {ratingModalOrder ? `#${ratingModalOrder.displayCode || ratingModalOrder.orderCode || ratingModalOrder.id}` : ''} • {ratingModalOrder?.kitchenName || 'Macra kitchen'}
                </AppText>
              </View>

              <Pressable
                onPress={() => setRatingModalOrder(null)}
                style={styles.modalCloseBtn}
                hitSlop={8}
              >
                <AppIcon name="close" size={18} color="#64748B" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={styles.modalScroll}>
              {modalFeedback ? (
                <View
                  style={{
                    marginBottom: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 10,
                    backgroundColor: modalFeedback.type === 'error' ? '#FEF2F2' : '#ECFDF5',
                    borderWidth: 1,
                    borderColor: modalFeedback.type === 'error' ? '#FECACA' : '#A7F3D0',
                  }}
                >
                  <AppText
                    variant="caption"
                    weight="bold"
                    color={modalFeedback.type === 'error' ? '#B91C1C' : '#047857'}
                  >
                    {modalFeedback.text}
                  </AppText>
                </View>
              ) : null}
              {/* Dishes list */}
              {ratingModalOrder?.items && (
                <View style={styles.modalItemsBox}>
                  <AppText variant="tiny" weight="bold" color="#64748B" style={{ marginBottom: 6 }}>
                    Items ordered:
                  </AppText>
                  <View style={styles.modalItemsWrap}>
                    {ratingModalOrder.items.map((item, idx) => (
                      <View key={idx} style={styles.modalItemPill}>
                        <AppIcon name="utensils" size={11} color={colors.primary} />
                        <AppText variant="tiny" weight="heavy" color="#1E293B" style={{ marginLeft: 4 }}>
                          {item.name} {item.quantity > 1 ? `× ${item.quantity}` : ''}
                        </AppText>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {/* Section 1: Food Rating */}
              <View style={styles.modalSection}>
                <View style={styles.modalSectionTitleRow}>
                  <View style={styles.sectionIconBadge}>
                    <AppIcon name="utensils" size={15} color="#E07945" />
                  </View>
                  <View style={{ marginLeft: 10, flex: 1 }}>
                    <AppText variant="body" weight="heavy" color="#1E293B">
                      Rate your Food & Meals
                    </AppText>
                    <AppText variant="tiny" color="#64748B">
                      Taste, packaging & nutritional quality
                    </AppText>
                  </View>
                </View>

                {!modalFoodSubmitted ? (
                  <>
                    {/* 5 Stars */}
                    <View style={styles.modalStarsRow}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Pressable
                          key={star}
                          onPress={() => {
                            setModalFoodRating(star);
                            if (ratingModalOrder?.id) {
                              setPendingRatings((prev) => ({ ...prev, [ratingModalOrder.id]: star }));
                            }
                          }}
                          style={styles.modalStarTouch}
                          hitSlop={6}
                        >
                          <AppIcon
                            name="star"
                            size={32}
                            color={star <= modalFoodRating ? '#E2B93B' : '#E2E8F0'}
                            fill={star <= modalFoodRating ? '#F5C542' : 'none'}
                          />
                        </Pressable>
                      ))}
                    </View>

                    <View style={styles.sentimentBadgeFood}>
                      <AppText variant="caption" weight="bold" color={colors.textPrimary}>
                        {getRatingSentiment(modalFoodRating)}
                      </AppText>
                    </View>

                    {/* Food Compliments */}
                    <AppText variant="tiny" weight="bold" color="#64748B" style={{ marginTop: 12, marginBottom: 8 }}>
                      What made your meal great?
                    </AppText>
                    <View style={styles.tagsWrap}>
                      {FOOD_COMPLIMENTS.map((tag) => {
                        const isSelected = modalFoodTags.includes(tag);
                        return (
                          <Pressable
                            key={tag}
                            onPress={() => handleToggleModalFoodTag(tag)}
                            style={[
                              styles.complimentTag,
                              isSelected && styles.complimentTagActiveFood,
                            ]}
                          >
                            <AppText
                              variant="caption"
                              weight={isSelected ? 'heavy' : 'medium'}
                              color={isSelected ? '#FFFFFF' : '#334155'}
                            >
                              {tag}
                            </AppText>
                          </Pressable>
                        );
                      })}
                    </View>

                    {/* Food Review Type Message Box */}
                    <View style={{ marginTop: 14 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                        <AppIcon name="message-square" size={14} color="#475569" />
                        <AppText variant="caption" weight="heavy" color="#475569" style={{ marginLeft: 6 }}>
                          Your food review
                        </AppText>
                      </View>
                      <TextInput
                        value={modalComment}
                        onChangeText={setModalComment}
                        placeholder="Type your review for the food (taste, freshness, seasoning, macros, portions)..."
                        placeholderTextColor="#94A3B8"
                        multiline
                        numberOfLines={3}
                        maxLength={300}
                        style={styles.modalTextInput}
                      />
                      <View style={{ alignItems: 'flex-end', marginTop: 4 }}>
                        <AppText variant="tiny" color="#94A3B8">
                          {modalComment.length}/300 characters
                        </AppText>
                      </View>
                    </View>

                    {/* Submit Food Review Button */}
                    <Pressable
                      onPress={handleSubmitModalFoodReview}
                      disabled={submittingReview}
                      style={({ pressed }) => [
                        styles.submitModalBtn,
                        pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
                      ]}
                    >
                      <AppText variant="body" weight="heavy" color="#FFFFFF">
                        {submittingReview ? 'Submitting...' : 'Submit Food Review'}
                      </AppText>
                    </Pressable>
                  </>
                ) : (
                  <View style={styles.submittedCardSection}>
                    <View style={styles.submittedHeaderRow}>
                      <View style={styles.submittedMiniBadge}>
                        <AppIcon name="check" size={14} color="#FFFFFF" strokeWidth={3} />
                      </View>
                      <View style={{ marginLeft: 8, flex: 1 }}>
                        <AppText variant="bodySmall" weight="heavy" color="#10B981">
                          Food Review Submitted
                        </AppText>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                          <AppIcon name="star" size={14} color="#E2B93B" fill="#F5C542" />
                          <AppText variant="caption" weight="heavy" color="#1E293B" style={{ marginLeft: 4 }}>
                            {modalFoodRating}.0 / 5.0 Rating
                          </AppText>
                        </View>
                      </View>
                    </View>

                    {modalFoodTags.length > 0 && (
                      <View style={styles.reviewedTagsWrap}>
                        {modalFoodTags.map((tag) => (
                          <View key={tag} style={styles.reviewedTagBadgeFood}>
                            <AppText variant="tiny" weight="bold" color="#EA580C">
                              {tag}
                            </AppText>
                          </View>
                        ))}
                      </View>
                    )}

                    {modalComment.trim().length > 0 && (
                      <View style={styles.reviewedQuoteBox}>
                        <AppIcon name="message-square" size={12} color="#64748B" style={{ marginTop: 2 }} />
                        <AppText variant="caption" color="#334155" style={{ marginLeft: 6, flex: 1, fontStyle: 'italic' }}>
                          "{modalComment.trim()}"
                        </AppText>
                      </View>
                    )}
                  </View>
                )}
              </View>

              <View style={{ height: 24 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Read-Only "View your feedback" Bottom Sheet Modal */}
      <Modal
        visible={Boolean(feedbackViewOrder)}
        transparent
        animationType="slide"
        onRequestClose={() => setFeedbackViewOrder(null)}
      >
        <View style={styles.feedbackViewOverlay}>
          <Pressable
            style={StyleSheet.absoluteFillObject}
            onPress={() => setFeedbackViewOrder(null)}
            accessibilityLabel="Close feedback sheet"
          />
          <View style={styles.feedbackViewCard}>
            <View style={styles.sheetHandle} />
            {/* Header */}
            <View style={styles.feedbackViewHeader}>
              <Pressable
                onPress={() => setFeedbackViewOrder(null)}
                style={styles.feedbackViewCloseBtn}
                hitSlop={10}
                accessibilityLabel="Close feedback view"
              >
                <AppIcon name="arrow-left" size={18} color={colors.primary} />
              </Pressable>
              <AppText variant="h3" weight="bold" color={colors.textPrimary} align="center" style={{ flex: 1 }}>
                Your Feedback
              </AppText>
              <View style={{ width: 36 }} />
            </View>

            {feedbackViewOrder ? (() => {
              const rev = feedbackViewOrder.review || {};
              const firstItem = feedbackViewOrder.items?.[0] || null;
              const dishImg = firstItem?.image || firstItem?.imageUrl || null;
              const ratingVal = rev.overallRating ?? rev.foodRating ?? rev.riderRating ?? '-';
              const tags = [...(rev.foodTags || []), ...(rev.riderTags || [])];
              return (
                <ScrollView showsVerticalScrollIndicator={false}>
                  {/* Author + Verified Order + Rating Pill */}
                  <View style={styles.postAuthorRow}>
                    <View style={styles.postAvatar}>
                      <AppIcon name="user" size={18} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1, marginLeft: spacing.sm + 2 }}>
                      <AppText variant="body" weight="bold" color={colors.textPrimary}>
                        {customer?.name || 'Customer'}
                      </AppText>
                      <View style={styles.verifiedRow}>
                        <AppIcon name="check-circle" size={12} color="#15803D" />
                        <AppText variant="caption" color="#15803D" style={{ marginLeft: 4 }}>
                          Verified order
                        </AppText>
                      </View>
                    </View>
                    <View style={styles.postRatingPill}>
                      <AppText variant="caption" weight="bold" color="#FFFFFF">
                        {ratingVal}
                      </AppText>
                      <AppIcon name="star" size={11} color="#FFFFFF" fill="#FFFFFF" style={{ marginLeft: 3 }} />
                    </View>
                  </View>

                  {/* Dish Card */}
                  <View style={styles.postDishBox}>
                    {dishImg ? (
                      <Image source={{ uri: dishImg }} style={styles.postDishThumb} resizeMode="cover" />
                    ) : (
                      <View style={[styles.postDishThumb, styles.dishThumbFallback]}>
                        <AppIcon name="shopping-bag" size={18} color={colors.accent} />
                      </View>
                    )}
                    <View style={{ flex: 1, marginLeft: spacing.sm + 2 }}>
                      <AppText variant="body" weight="bold" color={colors.textPrimary} numberOfLines={1}>
                        {firstItem?.name || 'Macra Meal'}
                      </AppText>
                      <AppText variant="caption" color={colors.textSecondary}>
                        Order #{feedbackViewOrder.displayCode || feedbackViewOrder.orderCode || feedbackViewOrder.id}
                      </AppText>
                    </View>
                  </View>

                  {/* Scores */}
                  <View style={styles.postScoresRow}>
                    {rev.foodRating != null && (
                      <View style={styles.postScoreChip}>
                        <AppIcon name="star" size={13} color="#E2B93B" fill="#F5C542" />
                        <AppText variant="caption" weight="bold" color={colors.textPrimary} style={{ marginLeft: 4 }}>
                          Food: {rev.foodRating}/5
                        </AppText>
                      </View>
                    )}
                    {rev.riderRating != null && (
                      <View style={styles.postScoreChip}>
                        <AppIcon name="star" size={13} color="#E2B93B" fill="#F5C542" />
                        <AppText variant="caption" weight="bold" color={colors.textPrimary} style={{ marginLeft: 4 }}>
                          Delivery: {rev.riderRating}/5
                        </AppText>
                      </View>
                    )}
                  </View>

                  {/* Tags */}
                  {tags.length > 0 && (
                    <View style={styles.postTagsWrap}>
                      {tags.map((tag) => (
                        <View key={tag} style={styles.postTagPill}>
                          <AppText variant="caption" weight="semibold" color={colors.accent}>
                            {tag}
                          </AppText>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Comment */}
                  {rev.feedbackMessage ? (
                    <AppText variant="body" color={colors.textPrimary} style={styles.postCommentText}>
                      {rev.feedbackMessage}
                    </AppText>
                  ) : null}

                  <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.md }}>
                    Submitted on {formatOrderPlacedAt(rev.reviewedAt || rev.updatedAt || feedbackViewOrder.createdAt)}
                  </AppText>
                </ScrollView>
              );
            })() : null}
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.screenPadding,
    backgroundColor: colors.canvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screenPadding,
    paddingVertical: spacing.md,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.softGreen,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleWrap: {
    flex: 1,
    alignItems: 'center',
  },
  refreshBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.softGreen,
  },
  activeOrderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: radius.card,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.forest,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  activeOrderInfo: {
    flex: 1,
    marginRight: 10,
  },
  liveTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.terracotta,
    marginRight: 5,
  },
  trackLiveBtn: {
    backgroundColor: colors.forest,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.button,
    ...shadows.subtle,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.button,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.forest,
    borderColor: colors.forest,
  },
  list: {
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  orderCard: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: {
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  statusDelivered: {
    backgroundColor: colors.softGreen,
    borderColor: colors.softGreen,
  },
  statusOther: {
    backgroundColor: colors.canvas,
    borderColor: colors.border,
  },
  itemsSummary: {
    marginVertical: spacing.xs,
  },
  itemSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  expandedDetails: {
    backgroundColor: colors.canvas,
    padding: spacing.sm,
    borderRadius: radius.md,
    marginVertical: spacing.xs,
  },
  detailLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  expandToggleBtn: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  reorderBtn: {
    flexDirection: 'row',
    backgroundColor: colors.forest,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.subtle,
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  trackOrderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    paddingHorizontal: 14,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: colors.forest,
    backgroundColor: 'rgba(255, 43, 133, 0.06)',
  },

  // Review System Card & Modal Styles
  reviewContainer: {
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  reviewedCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  reviewedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewedStarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  starBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  editReviewLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  reviewedTagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  reviewedTagBadgeFood: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FFEDD5',
    borderRadius: 10,
    paddingVertical: 2,
    paddingHorizontal: 7,
  },
  reviewedTagBadgeRider: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#DCFCE7',
    borderRadius: 10,
    paddingVertical: 2,
    paddingHorizontal: 7,
  },
  reviewedQuoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  // Unreviewed Prompt
  // Title on its own line, then the stars and the button side by side: fits from 320 px up.
  unreviewedPromptCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFBEB',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: '#FEF3C7',
  },
  unreviewedPromptInfo: {
    flexBasis: '100%',
  },
  quickStarsRow: {
    flexDirection: 'row',
    gap: 3,
    marginRight: 8,
    flexShrink: 1,
  },
  quickStarTouch: {
    padding: 2,
  },
  rateOrderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
  },

  // Review Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingHorizontal: 20,
    maxHeight: '90%',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalScroll: {
    paddingBottom: 20,
  },
  modalItemsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modalItemsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  modalItemPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modalSection: {
    marginBottom: 14,
  },
  modalSectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FFEDD5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  riderAvatarPill: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  verifiedPartnerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 6,
  },
  modalStarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginVertical: 8,
    paddingVertical: 10,
  },
  modalStarTouch: {
    padding: 4,
  },
  sentimentBadgeFood: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 12,
    alignSelf: 'center',
    marginTop: 4,
    marginBottom: 6,
  },
  sentimentBadgeRider: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ECFDF5',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignSelf: 'center',
    marginTop: 4,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  complimentTag: {
    backgroundColor: '#F8FAFC',
    borderRadius: 20,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  complimentTagActiveFood: {
    backgroundColor: '#EA580C',
    borderColor: '#EA580C',
  },
  complimentTagActiveRider: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  modalDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 14,
  },
  modalTextInput: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 12,
    ...fontMetrics('callout'),
    color: '#0F172A',
    minHeight: 76,
    textAlignVertical: 'top',
  },
  submitModalBtn: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 14,
    ...shadows.subtle,
  },
  submittedCardSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  submittedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  submittedMiniBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderLight,
    paddingHorizontal: spacing.md,
    height: 46,
    marginBottom: spacing.md,
    gap: 8,
    ...shadows.subtle,
  },
  searchInput: {
    flex: 1,
    ...fontMetrics('callout'),
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  dishCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  dishThumb: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
  },
  dishThumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
  },
  viewMenuLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 2,
    alignSelf: 'flex-start',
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
  dashedDivider: {
    height: 1,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderLight,
    marginVertical: spacing.sm + 2,
  },
  metaPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  priceChevronWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rateStarsInline: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratedInlineWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  feedbackLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  feedbackViewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(26, 11, 20, 0.5)',
    justifyContent: 'flex-end',
  },
  feedbackViewCard: {
    width: '100%',
    maxHeight: '85%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    borderTopWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  feedbackViewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.md,
    marginBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  feedbackViewCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  postAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  postRatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAB948',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  postDishBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: spacing.sm + 2,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  postDishThumb: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  postScoresRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.sm,
  },
  postScoreChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  postTagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
    marginBottom: spacing.sm,
  },
  postTagPill: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  postCommentText: {
    marginTop: spacing.xs,
  },
});
