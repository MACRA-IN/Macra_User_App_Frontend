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
import { View, StyleSheet, Pressable, ScrollView, Alert } from 'react-native';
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
import orderRepository from '../repositories/orderRepository';
import useCartStore from '../store/useCartStore';

const FILTERS = [
  { id: 'ALL', label: 'All Orders' },
  { id: 'DELIVERED', label: 'Delivered' },
];

export default function OrdersScreen() {
  const router = useRouter();
  const { addItem } = useCartStore();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [reorderingId, setReorderingId] = useState(null);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const res = await orderRepository.getOrderHistory();
      if (res.success) {
        setOrders(res.orders);
      }
    } finally {
      setLoading(false);
    }
  };

  // Identify active order if currently in progress
  const activeOrder = orders.find(
    (o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED' && o.status !== 'REJECTED_KITCHEN_BUSY'
  );

  // Past orders list
  const pastOrders = orders.filter((o) => {
    if (activeFilter === 'DELIVERED') {
      return o.status === 'DELIVERED';
    }
    // 'ALL' shows delivered and completed historical orders
    return o.status === 'DELIVERED' || o.status === 'CANCELLED';
  });

  const handleReorder = async (order) => {
    setReorderingId(order.id);
    const res = await orderRepository.revalidateAndPrepareReorder(order.id);
    setReorderingId(null);

    if (!res.success) {
      Alert.alert('Unable to Reorder', res.error || 'Items are currently unavailable.');
      return;
    }

    res.revalidatedItems.forEach((item) => {
      addItem(item.product, item.customizations, item.quantity);
    });

    if (res.priceChangesDetected) {
      Alert.alert(
        'Prices Updated',
        'Some dish or customization prices have changed since your last order. Current menu rates have been applied.',
        [{ text: 'View Basket', onPress: () => router.push('/cart') }]
      );
    } else {
      router.push('/cart');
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
              {activeOrder.id}
            </AppText>

            <AppText variant="caption" color={colors.muted}>
              {activeOrder.status === 'OUT_FOR_DELIVERY'
                ? 'Rider picked up and on the way'
                : 'Kitchen is freshly preparing your meal'}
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
        <LoadingIndicator message="Loading your past meal orders..." />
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
                      {order.id}
                    </AppText>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <AppIcon name="zap" size={11} color={colors.terracotta} />
                      <AppText variant="caption" color={colors.muted}>
                        {order.kitchenName || 'Madhapur Hub'}
                      </AppText>
                    </View>
                  </View>

                  <View style={[styles.statusBadge, isDelivered ? styles.statusDelivered : styles.statusOther]}>
                    <AppText
                      variant="tiny"
                      weight="heavy"
                      color={isDelivered ? colors.forest : colors.muted}
                    >
                      {order.status.replace(/_/g, ' ')}
                    </AppText>
                  </View>
                </View>

                {/* Items Summary */}
                <View style={styles.itemsSummary}>
                  {order.items?.map((item, idx) => (
                    <View key={idx} style={styles.itemSummaryRow}>
                      <AppText variant="bodySmall" weight="bold" color={colors.forest} style={{ flex: 1 }}>
                        {item.name} × {item.quantity}
                      </AppText>
                      <AppText variant="bodySmall" weight="bold" color={colors.forest}>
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
                        {order.deliveryAddress || 'Madhapur, Hyderabad'}
                      </AppText>
                    </View>
                    <View style={styles.detailLine}>
                      <AppText variant="caption" color={colors.muted}>Payment:</AppText>
                      <AppText variant="caption" weight="bold" color={colors.forest}>
                        {order.paymentMethod || 'UPI'} • CAPTURED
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
});
