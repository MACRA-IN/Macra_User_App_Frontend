/**
 * Macra Food — Order Details Screen
 * Comprehensive receipt, itemized customizations, kitchen details,
 * payment verification snapshot, and live price reordering.
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable, ScrollView, Alert, Image, Platform } from 'react-native';
import { isCodOrder, paymentLabel } from '../utils/orderPayment';
import { useRouter, useLocalSearchParams } from 'expo-router';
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
import useCartStore from '../store/useCartStore';
import useCustomerStore from '../store/useCustomerStore';

export default function OrderDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { addItem, clearCart } = useCartStore();
  const { isAuthenticated, authToken, customer } = useCustomerStore();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reordering, setReordering] = useState(false);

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
      <ScreenContainer safeArea style={{ backgroundColor: '#FFFFFF' }} contentContainerStyle={styles.centerContainer}>
        <LoadingIndicator />
      </ScreenContainer>
    );
  }

  if (!order) {
    return (
      <ScreenContainer safeArea style={{ backgroundColor: '#FFFFFF' }} contentContainerStyle={styles.centerContainer}>
        <EmptyState
          title="Order Not Found"
          description="We couldn't locate the requested order receipt."
          actionLabel="View All Orders"
          onAction={() => router.push('/orders')}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      scrollable
      safeArea
      style={{ backgroundColor: '#FFFFFF' }}
      contentContainerStyle={styles.container}
      header={
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
            <AppIcon name="arrow-left" size={20} color={colors.textPrimary} />
          </Pressable>
          <AppText variant="h3" weight="bold" color={colors.textPrimary}>
            Order Receipt #{order.displayCode || order.orderCode || order.id}
          </AppText>
          <View style={{ width: 40 }} />
        </View>
      }
      footer={
        <View style={styles.footerBar}>
          <PrimaryButton
            title={reordering ? 'Revalidating Prices...' : 'Reorder Meal'}
            onPress={handleReorder}
            disabled={reordering}
            style={styles.reorderBtn}
          />
          <SecondaryButton
            title="Track Live Status"
            onPress={() => router.push({ pathname: '/order-tracking', params: { orderId: order.id } })}
            style={styles.trackBtn}
          />
        </View>
      }
    >
      {/* Kitchen Hub & Status Card */}
      <View style={styles.card}>
        <View style={styles.statusRow}>
          <View style={styles.statusPill}>
            <AppText variant="tiny" weight="bold" color={colors.accent}>
              {(order.status || 'CONFIRMED').replace(/_/g, ' ')}
            </AppText>
          </View>
          <AppText variant="caption" color={colors.textMuted}>
            {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'Today'}
          </AppText>
        </View>

        <AppText variant="h3" weight="heavy" color={colors.primary} style={styles.kitchenName}>
          {order.kitchenName || 'Macra Cloud Kitchen'}
        </AppText>
        <AppText variant="caption" color={colors.textSecondary}>
          Prepared fresh in a Macra kitchen
        </AppText>
      </View>

      {/* Itemized Order List */}
      <View style={styles.card}>
        <AppText variant="caption" weight="bold" color={colors.textMuted} style={styles.cardLabel}>
          Items ordered ({order.items?.length || 0})
        </AppText>

        {order.items?.map((item, idx) => (
          <View key={item.id || idx} style={styles.itemRow}>
            {(item.image || item.imageUrl) && (
              <Image
                source={{ uri: item.image || item.imageUrl }}
                style={styles.orderDishThumb}
                resizeMode="cover"
              />
            )}
            <View style={styles.itemLeft}>
              <AppText variant="body" weight="bold" color={colors.textPrimary}>
                {item.quantity}x {item.name}
              </AppText>
              {item.customizations?.length > 0 && (
                <View style={styles.customizationChips}>
                  {item.customizations.map((c, cIdx) => (
                    <AppText key={cIdx} variant="tiny" color={colors.textSecondary}>
                      + {c.name} (₹{c.price})
                    </AppText>
                  ))}
                </View>
              )}
            </View>
            <AppText variant="body" weight="heavy" color={colors.textPrimary}>
              ₹{(item.unitPrice || 0) * (item.quantity || 1)}
            </AppText>
          </View>
        ))}
      </View>

      {/* Delivery Destination */}
      <View style={styles.card}>
        <AppText variant="caption" weight="bold" color={colors.textMuted} style={styles.cardLabel}>
          DELIVERY ADDRESS
        </AppText>
        <View style={styles.addressRow}>
          <AppIcon name="map-pin" size={18} color={colors.accent} style={{ marginRight: spacing.sm }} />
          <AppText variant="body" color={colors.textPrimary} style={{ flex: 1 }}>
            {order.deliveryAddress || 'Delivery address'}
          </AppText>
        </View>
      </View>

      {/* Bill Summary */}
      <View style={styles.card}>
        <AppText variant="caption" weight="bold" color={colors.textMuted} style={styles.cardLabel}>
          PAYMENT BREAKDOWN
        </AppText>

        <View style={styles.billRow}>
          <AppText variant="caption" color={colors.textSecondary}>Item Subtotal</AppText>
          <AppText variant="caption" weight="bold" color={colors.textPrimary}>₹{order.subtotal || order.totalAmount}</AppText>
        </View>

        {order.discountAmount > 0 && (
          <View style={styles.billRow}>
            <AppText variant="caption" color={colors.success}>Coupon Discount ({order.appliedCoupon})</AppText>
            <AppText variant="caption" weight="bold" color={colors.success}>-₹{order.discountAmount}</AppText>
          </View>
        )}

        <View style={styles.billRow}>
          <AppText variant="caption" color={colors.textSecondary}>Delivery Partner Fee</AppText>
          <AppText variant="caption" weight="bold" color={colors.textPrimary}>₹{Number(order.deliveryFee || 0)}</AppText>
        </View>

        <View style={styles.billRow}>
          <AppText variant="caption" color={colors.textSecondary}>Taxes & Food Packaging</AppText>
          <AppText variant="caption" weight="bold" color={colors.textPrimary}>₹{Number(order.taxes || 0) + Number(order.packagingFee || 0)}</AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.billRow}>
          <AppText variant="body" weight="heavy" color={colors.primary}>{isCodOrder(order) && order.paymentStatus !== 'COLLECTED' ? 'Total' : 'Grand Total Paid'}</AppText>
          <AppText variant="h3" weight="heavy" color={colors.accent}>₹{order.totalAmount}</AppText>
        </View>

        <View style={styles.txnRow}>
          <AppIcon name="shield" size={14} color={colors.success} style={{ marginRight: 6 }} />
          <AppText variant="tiny" color={colors.textMuted}>
            {paymentLabel(order)}
          </AppText>
        </View>
      </View>

      {/* Customer Review Summary Card */}
      {order.status === 'DELIVERED' && (
        <View style={styles.card}>
          <View style={styles.reviewHeaderRow}>
            <View>
              <AppText variant="caption" weight="bold" color={colors.textMuted} style={styles.cardLabel}>
                ORDER REVIEW & FEEDBACK
              </AppText>
              <AppText variant="body" weight="heavy" color={colors.forest}>
                {order.review ? `Rated ${order.review.overallRating ?? order.review.foodRating ?? '-'} Stars` : 'Meal Delivered'}
              </AppText>
            </View>

            <Pressable
              onPress={() => router.push({ pathname: '/order-tracking', params: { orderId: order.id } })}
              style={styles.reviewActionBtn}
            >
              <AppIcon name={order.review ? 'edit' : 'star'} size={14} color={colors.primary} />
              <AppText variant="caption" weight="heavy" color={colors.primary} style={{ marginLeft: 4 }}>
                {order.review ? 'Edit Review' : 'Rate Order'}
              </AppText>
            </Pressable>
          </View>

          {order.review ? (
            <View style={styles.reviewDetailsBox}>
              <View style={styles.reviewScoreRow}>
                <View style={styles.reviewScoreItem}>
                  <AppText variant="tiny" color={colors.muted}>Food</AppText>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <AppIcon name="star" size={13} color="#F59E0B" fill="#FFB800" />
                    <AppText variant="caption" weight="heavy" color={colors.forest} style={{ marginLeft: 4 }}>
                      {order.review.foodRating ?? '-'}
                    </AppText>
                  </View>
                </View>

                <View style={styles.reviewScoreDivider} />

                <View style={styles.reviewScoreItem}>
                  <AppText variant="tiny" color={colors.muted}>
                    Delivery ({order.review.riderName || order.riderName || 'Rider'})
                  </AppText>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <AppIcon name="star" size={13} color="#F59E0B" fill="#FFB800" />
                    <AppText variant="caption" weight="heavy" color={colors.forest} style={{ marginLeft: 4 }}>
                      {order.review.riderRating ?? '-'}
                    </AppText>
                  </View>
                </View>
              </View>

              {Array.isArray(order.review.foodTags) && order.review.foodTags.length > 0 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {order.review.foodTags.map((tag) => (
                    <View
                      key={tag}
                      style={{
                        backgroundColor: '#FFF7ED',
                        borderWidth: 1,
                        borderColor: '#FED7AA',
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 12,
                      }}
                    >
                      <AppText variant="tiny" weight="bold" color="#C2410C">
                        {tag}
                      </AppText>
                    </View>
                  ))}
                </View>
              ) : null}

              {order.review.feedbackMessage ? (
                <View style={styles.reviewQuoteRow}>
                  <AppIcon name="message-square" size={12} color="#64748B" style={{ marginTop: 2 }} />
                  <AppText variant="caption" color={colors.forest} style={{ marginLeft: 6, flex: 1, fontStyle: 'italic' }}>
                    "{order.review.feedbackMessage}"
                  </AppText>
                </View>
              ) : null}
            </View>
          ) : (
            <AppText variant="caption" color={colors.muted} style={{ marginTop: 4 }}>
              Help {order.riderName || 'your rider'} and the culinary team by sharing your rating and feedback.
            </AppText>
          )}
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.screenPadding,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screenPadding,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    backgroundColor: colors.surface,
  },
  backBtn: {
    padding: spacing.xs,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  cardLabel: {
    marginBottom: spacing.sm,
    letterSpacing: 0.5,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  statusPill: {
    backgroundColor: colors.accentLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  kitchenName: {
    marginBottom: 2,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  orderDishThumb: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    marginRight: spacing.sm,
    backgroundColor: '#F1F5F9',
  },
  itemLeft: {
    flex: 1,
  },
  customizationChips: {
    marginTop: 2,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.sm,
  },
  txnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  footerBar: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  reorderBtn: {
    flex: 1,
  },
  trackBtn: {
    flex: 1,
  },
  reviewHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  reviewActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF0F5',
    borderWidth: 1,
    borderColor: '#FFD6E5',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
  },
  reviewDetailsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: radius.md,
    padding: spacing.sm,
    marginTop: spacing.xs,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  reviewScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  reviewScoreItem: {
    alignItems: 'center',
  },
  reviewScoreDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.borderLight,
  },
  reviewQuoteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.sm,
    padding: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
});

