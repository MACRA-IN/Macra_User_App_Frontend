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
import { View, StyleSheet, Pressable, ScrollView, Alert, Modal, TextInput, Platform } from 'react-native';
import { TERMINAL_ORDER_STATUSES, orderStatusLabel, paymentLabel } from '../utils/orderPayment';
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
  if (!rating || rating === 0) return 'Tap a star to rate your food (1-5)';
  switch (rating) {
    case 5:
      return '5.0 / 5 · Outstanding! Loved the taste & macros';
    case 4:
      return '4.0 / 5 · Very Good · Clean & wholesome';
    case 3:
      return '3.0 / 5 · Good · Met expectations';
    case 2:
      return '2.0 / 5 · Fair · Could be improved';
    case 1:
      return '1.0 / 5 · Poor · Needs attention';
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
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [reorderingId, setReorderingId] = useState(null);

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
  const activeOrder = orders.find(
    (o) => !TERMINAL_ORDER_STATUSES.includes(o.status) && o.status !== 'REJECTED_KITCHEN_BUSY'
  );

  // Past orders list
  const pastOrders = orders.filter((o) => {
    if (activeFilter === 'DELIVERED') {
      return o.status === 'DELIVERED';
    }
    // 'ALL' shows delivered and completed historical orders
    return TERMINAL_ORDER_STATUSES.includes(o.status);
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
      {/* Clean Top Header with Circular Back Button */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.push('/home')}
          style={styles.backBtn}
          hitSlop={10}
          accessibilityLabel="Back to Home"
        >
          <AppIcon name="arrow-left" size={18} color={colors.forest} />
        </Pressable>

        <View style={styles.headerTitleWrap}>
          <AppText variant="h3" weight="heavy" color={colors.forest}>
            My Orders
          </AppText>
          <AppText variant="tiny" color={colors.muted}>
            Meal history & past deliveries
          </AppText>
        </View>

        <Pressable
          onPress={loadOrders}
          hitSlop={8}
          style={styles.refreshBtn}
          accessibilityLabel="Refresh orders"
        >
          <AppIcon name="refresh" size={13} color={colors.forest} />
          <AppText variant="caption" weight="bold" color={colors.forest} style={{ marginLeft: 4 }}>
            Refresh
          </AppText>
        </Pressable>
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
            const isExpanded = expandedOrderId === order.id;

            return (
              <View key={order.id} style={styles.orderCard}>
                {/* Header Row */}
                <View style={styles.cardHeader}>
                  <View style={styles.headerLeft}>
                    <AppText variant="body" weight="heavy" color={colors.forest}>
                      {order ? `#${order.displayCode || order.orderCode || order.id}` : ''}
                    </AppText>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <AppIcon name="zap" size={11} color={colors.terracotta} />
                      <AppText variant="caption" color={colors.muted}>
                        {order.kitchenName || 'Macra kitchen'}
                      </AppText>
                    </View>
                  </View>

                  <View style={[styles.statusBadge, isDelivered ? styles.statusDelivered : styles.statusOther]}>
                    <AppText
                      variant="tiny"
                      weight="heavy"
                      color={isDelivered ? colors.forest : colors.muted}
                    >
                      {orderStatusLabel(order.status)}
                    </AppText>
                  </View>
                </View>

                {/* Items Summary */}
                <View style={styles.itemsSummary}>
                  {order.items?.map((item, idx) => (
                    <View key={idx} style={styles.itemSummaryRow}>
                      <AppText variant="bodySmall" weight="bold" color={colors.forest} style={{ flex: 1, minWidth: 0 }}>
                        {item.quantity || 1} × {item.name}
                      </AppText>
                      <AppText variant="bodySmall" weight="bold" color={colors.forest} style={{ marginLeft: 12 }}>
                        ₹{(item.unitPrice || item.price || 0) * (item.quantity || 1)}
                      </AppText>
                    </View>
                  ))}
                </View>

                {/* Bill & Destination Toggle */}
                {isExpanded && (
                  <View style={styles.expandedDetails}>
                    <View style={styles.detailLine}>
                      <AppText variant="caption" color={colors.muted}>Destination:</AppText>
                      <AppText variant="caption" weight="medium" color={colors.forest} style={{ flex: 1, textAlign: 'right' }}>
                        {order.deliveryAddress || 'Delivery address'}
                      </AppText>
                    </View>
                    <View style={styles.detailLine}>
                      <AppText variant="caption" color={colors.muted}>Payment:</AppText>
                      <AppText variant="caption" weight="bold" color={colors.forest}>
                        {paymentLabel(order)}
                      </AppText>
                    </View>
                  </View>
                )}

                <Pressable
                  onPress={() => setExpandedOrderId(isExpanded ? null : order.id)}
                  style={styles.expandToggleBtn}
                >
                  <AppText variant="tiny" weight="bold" color={colors.muted}>
                    {isExpanded ? 'Hide Details ▲' : 'View Full Details & Bill ▼'}
                  </AppText>
                </Pressable>

                {/* Delivered Order Review Card (Real-time application UX) */}
                {isDelivered && (
                  <View style={styles.reviewContainer}>
                    {order.review ? (
                      <View style={styles.reviewedCard}>
                        <View style={styles.reviewedHeader}>
                          <View style={styles.reviewedStarsRow}>
                            <View style={styles.starBadgeContainer}>
                              <AppIcon name="star" size={14} color="#D97706" fill="#F59E0B" />
                              <AppText variant="caption" weight="heavy" color="#B45309" style={{ marginLeft: 4 }}>
                                {order.review.overallRating ?? order.review.foodRating ?? '-'}
                              </AppText>
                            </View>
                            <AppText variant="tiny" weight="bold" color="#64748B" style={{ marginLeft: 8 }}>
                              Food {order.review.foodRating ?? '-'} · Rider {order.review.riderRating ?? '-'}
                            </AppText>
                          </View>

                          <Pressable
                            onPress={() => handleOpenReviewModal(order)}
                            style={styles.editReviewLink}
                            hitSlop={6}
                          >
                            <AppIcon name="edit" size={12} color={colors.primary} />
                            <AppText variant="tiny" weight="heavy" color={colors.primary} style={{ marginLeft: 4 }}>
                              Edit Review
                            </AppText>
                          </Pressable>
                        </View>

                        {/* Compliment badges */}
                        {((order.review.foodTags && order.review.foodTags.length > 0) ||
                          (order.review.riderTags && order.review.riderTags.length > 0)) && (
                          <View style={styles.reviewedTagsWrap}>
                            {(order.review.foodTags || []).map((tag) => (
                              <View key={tag} style={styles.reviewedTagBadgeFood}>
                                <AppText variant="tiny" weight="bold" color="#EA580C">
                                  {tag}
                                </AppText>
                              </View>
                            ))}
                            {(order.review.riderTags || []).map((tag) => (
                              <View key={tag} style={styles.reviewedTagBadgeRider}>
                                <AppText variant="tiny" weight="bold" color={colors.primary}>
                                  {tag}
                                </AppText>
                              </View>
                            ))}
                          </View>
                        )}

                        {/* Feedback message quote if provided */}
                        {order.review.feedbackMessage ? (
                          <View style={styles.reviewedQuoteBox}>
                            <AppIcon name="message-square" size={12} color="#64748B" style={{ marginTop: 2 }} />
                            <AppText variant="caption" color="#334155" style={{ marginLeft: 6, flex: 1, fontStyle: 'italic' }}>
                              "{order.review.feedbackMessage}"
                            </AppText>
                          </View>
                        ) : null}
                      </View>
                    ) : (
                      <View style={styles.unreviewedPromptCard}>
                        <View style={styles.unreviewedPromptInfo}>
                          <AppText variant="bodySmall" weight="heavy" color="#0F172A">
                            Rate your food & delivery
                          </AppText>
                          <AppText variant="tiny" color="#64748B">
                            Help chef & delivery partner improve
                          </AppText>
                        </View>

                        <View style={styles.quickStarsRow}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Pressable
                              key={star}
                              onPress={() => handleOpenReviewModal(order, star)}
                              style={styles.quickStarTouch}
                              hitSlop={4}
                            >
                              <AppIcon name="star" size={20} color="#CBD5E1" fill="none" />
                            </Pressable>
                          ))}
                        </View>

                        <Pressable
                          onPress={() => handleOpenReviewModal(order, 0)}
                          style={styles.rateOrderBtn}
                        >
                          <AppIcon name="star" size={13} color="#FFFFFF" fill="none" style={{ marginRight: 4 }} />
                          <AppText variant="tiny" weight="heavy" color="#FFFFFF">
                            Rate Order
                          </AppText>
                        </Pressable>
                      </View>
                    )}
                  </View>
                )}

                {/* Card Footer: Total Paid & Actions */}
                <View style={styles.cardFooter}>
                  <View>
                    <AppText variant="tiny" color={colors.muted}>Total Paid</AppText>
                    <AppText variant="title2" weight="heavy" color={colors.forest}>
                      ₹{order.totalAmount || 0}
                    </AppText>
                  </View>

                  <View style={styles.cardActionsRow}>
                    <Pressable
                      onPress={() => router.push({ pathname: '/order-tracking', params: { orderId: order.id } })}
                      style={({ pressed }) => [
                        styles.trackOrderBtn,
                        pressed && { opacity: 0.88, transform: [{ scale: 0.98 }] },
                      ]}
                      accessibilityLabel="Track this order"
                    >
                      <AppIcon name="map-pin" size={13} color={colors.forest} />
                      <AppText variant="caption" weight="bold" color={colors.forest} style={{ marginLeft: 4 }}>
                        Track
                      </AppText>
                    </Pressable>

                    <Pressable
                      onPress={() => handleReorder(order)}
                      disabled={reorderingId === order.id}
                      style={({ pressed }) => [
                        styles.reorderBtn,
                        pressed && { opacity: 0.88, transform: [{ scale: 0.98 }] },
                      ]}
                    >
                      <AppText variant="bodySmall" weight="bold" color="#FFFFFF">
                        {reorderingId === order.id ? 'Reordering...' : 'Reorder'}
                      </AppText>
                    </Pressable>
                  </View>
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
                          onPress={() => setModalFoodRating(star)}
                          style={styles.modalStarTouch}
                          hitSlop={6}
                        >
                          <AppIcon
                            name="star"
                            size={32}
                            color={star <= modalFoodRating ? '#F59E0B' : '#E2E8F0'}
                            fill={star <= modalFoodRating ? '#FFB800' : 'none'}
                          />
                        </Pressable>
                      ))}
                    </View>

                    <View style={styles.sentimentBadgeFood}>
                      <AppIcon name="star" size={13} color="#D97706" fill={modalFoodRating > 0 ? '#F59E0B' : 'none'} />
                      <AppText variant="caption" weight="heavy" color="#B45309" style={{ marginLeft: 6 }}>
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
                      <AppIcon name="star" size={18} color="#FFFFFF" fill="#FFFFFF" style={{ marginRight: 8 }} />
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
                          <AppIcon name="star" size={14} color="#F59E0B" fill="#FFB800" />
                          <AppText variant="caption" weight="heavy" color="#1E293B" style={{ marginLeft: 4 }}>
                            {modalFoodRating}.0 / 5.0 Rating
                          </AppText>
                        </View>
                      </View>

                      <Pressable
                        onPress={() => setModalFoodSubmitted(false)}
                        style={styles.miniEditBtn}
                        hitSlop={6}
                      >
                        <AppIcon name="edit" size={12} color={colors.primary} />
                        <AppText variant="tiny" weight="heavy" color={colors.primary} style={{ marginLeft: 4 }}>
                          Edit
                        </AppText>
                      </Pressable>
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

              <View style={styles.modalDivider} />

              {/* Section 2: Rider Rating (Stars only, separate submit button) */}
              <View style={styles.modalSection}>
                <View style={styles.modalSectionTitleRow}>
                  <View style={styles.riderAvatarPill}>
                    <AppText variant="bodySmall" weight="heavy" color="#FFFFFF">
                      {(ratingModalOrder?.riderName || 'Delivery partner').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                    </AppText>
                  </View>
                  <View style={{ marginLeft: 10, flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <AppText variant="body" weight="heavy" color="#1E293B">
                        {ratingModalOrder?.riderName || 'Delivery partner'}
                      </AppText>
                      <View style={styles.verifiedPartnerBadge}>
                        <AppIcon name="check-circle" size={10} color="#FFFFFF" strokeWidth={3} />
                        <AppText variant="tiny" weight="heavy" color="#FFFFFF" style={{ marginLeft: 3, fontSize: 10 }}>
                          Verified
                        </AppText>
                      </View>
                    </View>
                    <AppText variant="tiny" color="#64748B">
                      Delivery Partner · Safe bike delivery
                    </AppText>
                  </View>
                </View>

                {!modalRiderSubmitted ? (
                  <>
                    {/* 5 Rider Stars (Default empty) */}
                    <View style={styles.modalStarsRow}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Pressable
                          key={star}
                          onPress={() => setModalRiderRating(star)}
                          style={styles.modalStarTouch}
                          hitSlop={6}
                        >
                          <AppIcon
                            name="star"
                            size={32}
                            color={star <= modalRiderRating ? '#F59E0B' : '#E2E8F0'}
                            fill={star <= modalRiderRating ? '#FFB800' : 'none'}
                          />
                        </Pressable>
                      ))}
                    </View>

                    <View style={styles.sentimentBadgeRider}>
                      <AppIcon name="truck" size={13} color="#059669" />
                      <AppText variant="caption" weight="heavy" color="#047857" style={{ marginLeft: 6 }}>
                        {getRiderSentiment(modalRiderRating)}
                      </AppText>
                    </View>

                    {/* Submit Rider Review Button */}
                    <Pressable
                      onPress={handleSubmitModalRiderReview}
                      disabled={submittingReview}
                      style={({ pressed }) => [
                        styles.submitModalBtn,
                        pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
                      ]}
                    >
                      <AppIcon name="star" size={18} color="#FFFFFF" fill="#FFFFFF" style={{ marginRight: 8 }} />
                      <AppText variant="body" weight="heavy" color="#FFFFFF">
                        {submittingReview ? 'Submitting...' : 'Submit Rider Review'}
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
                          Rider Rating Submitted
                        </AppText>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                          <AppIcon name="star" size={14} color="#F59E0B" fill="#FFB800" />
                          <AppText variant="caption" weight="heavy" color="#1E293B" style={{ marginLeft: 4 }}>
                            {modalRiderRating}.0 / 5.0 Rating
                          </AppText>
                        </View>
                      </View>

                      <Pressable
                        onPress={() => setModalRiderSubmitted(false)}
                        style={styles.miniEditBtn}
                        hitSlop={6}
                      >
                        <AppIcon name="edit" size={12} color={colors.primary} />
                        <AppText variant="tiny" weight="heavy" color={colors.primary} style={{ marginLeft: 4 }}>
                          Edit
                        </AppText>
                      </Pressable>
                    </View>

                    <AppText variant="caption" color="#64748B" style={{ marginTop: 6 }}>
                      Thank you for rating {ratingModalOrder?.riderName || 'your delivery partner'}'s delivery service.
                    </AppText>
                  </View>
                )}
              </View>

              <View style={{ height: 24 }} />
            </ScrollView>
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
    marginLeft: 12,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.softGreen,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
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
    backgroundColor: colors.forest,
    height: 44,
    paddingHorizontal: 18,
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
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#FEF3C7',
  },
  modalStarTouch: {
    padding: 4,
  },
  sentimentBadgeFood: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF3C7',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignSelf: 'center',
    marginTop: 4,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#FDE68A',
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
    fontSize: 14,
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
});
