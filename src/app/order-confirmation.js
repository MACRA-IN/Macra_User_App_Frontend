/**
 * Macra Food — Order Confirmation Screen
 * Dedicated post-checkout confirmation screen presenting the assigned order ID,
 * kitchen preparation details, ETA, and direct actions to track or return to the menu.
 */

import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Pressable, BackHandler, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
  PrimaryButton,
  SecondaryButton,
  LoadingIndicator,
} from '../components';
import orderRepository from '../repositories/orderRepository';
import useCustomerStore from '../store/useCustomerStore';

export default function OrderConfirmationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { isAuthenticated, authToken, customer } = useCustomerStore();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrder();
  }, [params.orderId, isAuthenticated, authToken]);

  useEffect(() => {
    if (Platform.OS !== 'android' || params.fromCheckout !== '1') return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      router.replace('/home');
      return true;
    });
    return () => sub.remove();
  }, [params.fromCheckout, router]);

  const loadOrder = async () => {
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

  if (loading) {
    return (
      <ScreenContainer safeArea style={{ backgroundColor: '#FFFFFF' }} contentContainerStyle={styles.centerContainer}>
        <LoadingIndicator />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      safeArea
      style={{ backgroundColor: '#FFFFFF' }}
      contentContainerStyle={styles.container}
      footer={
        <View style={styles.footerBar}>
          <PrimaryButton
            title="Track Live Order Status"
            icon={<AppIcon name="arrow-right" size={16} color={colors.surface} />}
            onPress={() =>
              router.replace({
                pathname: '/order-tracking',
                params: { orderId: order?.id, fromCheckout: '1' },
              })
            }
            size="large"
            style={styles.primaryBtn}
          />
          <SecondaryButton
            title="Return to Menu"
            onPress={() => router.replace('/home')}
            size="large"
          />
        </View>
      }
    >
      <View style={styles.content}>
        {/* Verified Green Check Circle */}
        <View style={styles.checkCircle}>
          <AppIcon name="check" size={32} color="#FFFFFF" />
        </View>

        <AppText variant="hero" weight="heavy" color={colors.primary} style={styles.title}>
          Order confirmed
        </AppText>
        <AppText variant="body" color={colors.textSecondary} align="center" style={styles.subtitle}>
          Your order #{order?.id || 'ORD_CONFIRMED'} has been received and sent to our chefs.
        </AppText>

        <View style={styles.orderCard}>
          <View style={styles.orderTopRow}>
            <View style={styles.badgeLive}>
              <View style={styles.greenDot} />
              <AppText variant="tiny" weight="bold" color={colors.success}>
                Kitchen preparing
              </AppText>
            </View>
            <AppText variant="caption" weight="heavy" color={colors.primary}>
              #{order?.id}
            </AppText>
          </View>

          <View style={styles.infoRow}>
            <AppText variant="caption" color={colors.textMuted}>
              Assigned Kitchen Hub:
            </AppText>
            <AppText variant="caption" weight="bold" color={colors.textPrimary}>
              {order?.kitchenName || 'Macra kitchen'}
            </AppText>
          </View>

          <View style={styles.infoRow}>
            <AppText variant="caption" color={colors.textMuted}>
              Estimated Delivery:
            </AppText>
            <AppText variant="caption" weight="bold" color={colors.accent}>
              {order?.estimatedDeliveryMinutes != null ? `~${order.estimatedDeliveryMinutes} Minutes` : 'Live on tracking'}
            </AppText>
          </View>

          <View style={styles.infoRow}>
            <AppText variant="caption" color={colors.textMuted}>
              Delivery Destination:
            </AppText>
            <AppText variant="caption" weight="bold" color={colors.textPrimary} style={{ maxWidth: '60%', textAlign: 'right' }}>
              {order?.deliveryAddress || 'Hyderabad'}
            </AppText>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <AppText variant="body" weight="bold" color={colors.textPrimary}>
              Total Paid:
            </AppText>
            <AppText variant="body" weight="heavy" color={colors.accent}>
              ₹{order?.totalAmount || '0'}
            </AppText>
          </View>
        </View>

        {/* Contactless assurance badge */}
        <View style={styles.assuranceBox}>
          <AppIcon name="shield" size={16} color={colors.success} style={{ marginRight: 6 }} />
          <AppText variant="caption" color={colors.textSecondary}>
            100% Prepared in clean, proprietary Macra cloud kitchens.
          </AppText>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.screenPadding,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '100%',
    maxWidth: 480,
    alignItems: 'center',
  },
  checkCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    ...shadows.elevated,
  },
  title: {
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  subtitle: {
    marginBottom: spacing.xl,
    lineHeight: 22,
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.xl,
    padding: spacing.lg,
    width: '100%',
    borderWidth: 1,
    borderColor: '#EAEAEA',
    ...shadows.card,
    marginBottom: spacing.lg,
  },
  orderTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  badgeLive: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF0F5',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginRight: 6,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: spacing.sm,
  },
  assuranceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  footerBar: {
    width: '100%',
    maxWidth: 480,
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: '#FFFFFF',
    alignSelf: 'center',
  },
  primaryBtn: {
    marginBottom: 4,
  },
});

