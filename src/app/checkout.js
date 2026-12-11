/**
 * Macra Food — Checkout Review Screen (Screen 5)
 * Final pre-payment review of delivery address, assigned kitchen, itemized meals,
 * operational serviceability revalidation, and bill estimate.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, Pressable, ScrollView, Alert } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
  PrimaryButton,
  LoadingIndicator,
  AuthSheet,
} from '../components';
import useCartStore from '../store/useCartStore';
import useCustomerStore from '../store/useCustomerStore';
import useLocationStore from '../store/useLocationStore';
import { calculateHaversineDistanceKm } from '../services/location/placesSearchService';
import kitchenRepository from '../repositories/kitchenRepository';
import networkService from '../services/network/networkService';

export default function CheckoutReviewScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const { customer, selectedLocation, selectedAddress, assignedKitchen, isAuthenticated } = useCustomerStore();
  const deliveryLocation = useLocationStore((state) => state.deliveryLocation);
  const deviceLocation = useLocationStore((state) => state.deviceLocation);
  const [showAuthSheet, setShowAuthSheet] = useState(false);
  const {
    items,
    appliedCoupon,
    getSubtotal,
    getDiscountAmount,
    getDeliveryFee,
    getTaxes,
    getPackagingFee,
    getGrandTotal,
    cartKitchenId,
  } = useCartStore();

  const [revalidating, setRevalidating] = useState(false);
  const [validationError, setValidationError] = useState(null);

  // Prevent landing back on a stale completed checkout stack after cart has been cleared,
  // but only redirect when this screen is actually focused (avoid hijacking payment -> tracking).
  useEffect(() => {
    if (pathname === '/checkout' && items.length === 0 && !revalidating) {
      router.replace('/home');
    }
  }, [pathname, items.length, revalidating, router]);

  const subtotal = getSubtotal();
  const discountAmount = getDiscountAmount();
  const deliveryFee = getDeliveryFee();
  const taxes = getTaxes();
  const packagingFee = getPackagingFee();
  const grandTotal = getGrandTotal();

  const formattedAddress =
    deliveryLocation?.formattedAddress ||
    deliveryLocation?.addressLine ||
    selectedAddress?.formattedAddress ||
    selectedAddress?.addressLine ||
    selectedLocation?.addressLine ||
    '';

  // Placeholder names saved by older builds ("Member", "Customer") are not shown as a person.
  const realName = (n) => {
    const v = String(n || '').trim();
    return ['member', 'customer', 'macra customer'].includes(v.toLowerCase()) ? '' : v;
  };
  const receiverName =
    realName(deliveryLocation?.receiverName) ||
    realName(selectedAddress?.receiverName) ||
    realName(customer?.name) ||
    '';

  // Stored as +91XXXXXXXXXX or XXXXXXXXXX: always show the 10-digit number once.
  const receiverPhone = String(
    deliveryLocation?.receiverPhone || selectedAddress?.receiverPhone || customer?.phone || ''
  ).replace(/\D/g, '').slice(-10);

  const distanceDiffKm = useMemo(() => {
    if (deliveryLocation?.latitude && deviceLocation?.latitude) {
      return calculateHaversineDistanceKm(
        deviceLocation.latitude,
        deviceLocation.longitude,
        deliveryLocation.latitude,
        deliveryLocation.longitude
      );
    }
    return null;
  }, [deliveryLocation?.latitude, deliveryLocation?.longitude, deviceLocation?.latitude, deviceLocation?.longitude]);

  const isFarAway = distanceDiffKm != null && distanceDiffKm > 5;

  const executePaymentRevalidation = async () => {
    try {
      setRevalidating(true);
      setValidationError(null);

      // A saved delivery address is required to place an order (it can be skipped until now).
      const addressId = selectedAddress?.addressId || selectedAddress?.id;
      if (!addressId || !/^[1-9]\d*$/.test(String(addressId))) {
        setValidationError('Please choose or add a delivery address to continue.');
        router.push('/checkout-address');
        return;
      }

      // Revalidate serviceability for the address the order will be delivered to.
      const serviceRes = await kitchenRepository.evaluateKitchenServiceability({
        latitude: selectedAddress?.latitude,
        longitude: selectedAddress?.longitude,
        area: selectedAddress?.area,
      });

      if (!serviceRes.isServiceable) {
        setValidationError(serviceRes.message || 'Kitchen hub is currently unavailable.');
        return;
      }

      // Check kitchen consistency
      if (cartKitchenId && serviceRes.kitchen?.id !== cartKitchenId) {
        setValidationError(
          'Your basket originated from a different Macra kitchen hub. Please review your basket.'
        );
        return;
      }

      if (serviceRes.kitchen) useCustomerStore.getState().setAssignedKitchen(serviceRes.kitchen);

      // Proceed to the Cash on Delivery step
      router.push('/payment-select');
    } catch (err) {
      setValidationError('Unable to revalidate kitchen dispatch. Please try again.');
    } finally {
      setRevalidating(false);
    }
  };

  const handleProceedToPayment = async () => {
    if (!networkService.isConnected) {
      Alert.alert(
        'Offline Mode',
        'Please connect to the internet to place your order.',
        [{ text: 'OK' }]
      );
      return;
    }
    if (!isAuthenticated || customer?.isGuest) {
      setShowAuthSheet(true);
      return;
    }
    await executePaymentRevalidation();
  };

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.scrollContent}
      header={
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.headerTitles}>
            <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
              Review Order
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Step 1 of 2 • Review
            </AppText>
          </View>
        </View>
      }
      footer={
        <View style={styles.footerBar}>
          <View style={styles.footerPriceCol}>
            <AppText variant="tiny" weight="bold" color={colors.muted} style={styles.footerLabel}>
              TOTAL PAYABLE
            </AppText>
            <AppText variant="title1" weight="heavy" color={colors.forest} style={styles.footerAmount}>
              ₹{grandTotal}
            </AppText>
          </View>

          <PrimaryButton
            title={!isAuthenticated || customer?.isGuest ? 'Log In to Continue' : 'Continue to Payment'}
            icon={<AppIcon name="arrow-right" size={16} color="#FFFFFF" />}
            onPress={handleProceedToPayment}
            loading={revalidating}
            style={styles.payBtn}
          />
        </View>
      }
    >
      {/* Revalidation Error Banner */}
      {validationError && (
        <View style={styles.errorBanner}>
          <AppIcon name="alert" size={14} color={colors.error} />
          <AppText variant="caption" weight="bold" color={colors.error} style={{ marginLeft: 6 }}>
            {validationError}
          </AppText>
        </View>
      )}

      {/* Guest Notice Banner */}
      {(!isAuthenticated || customer?.isGuest) && (
        <Pressable
          onPress={() => setShowAuthSheet(true)}
          style={styles.guestNoticeCard}
          accessibilityLabel="Log in or create account to complete order"
        >
          <View style={styles.guestNoticeRow}>
            <AppIcon name="user" size={16} color={colors.accent} />
            <View style={{ flex: 1, marginLeft: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <AppText variant="caption" weight="bold" color={colors.primary}>
                  Log In to Complete Order
                </AppText>
                <AppText variant="tiny" weight="bold" color={colors.accent}>
                  Log In / Sign Up →
                </AppText>
              </View>
              <AppText variant="tiny" color={colors.textSecondary} style={{ marginTop: 2 }}>
                Log in or create an account with your mobile number to verify delivery and track live order status.
              </AppText>
            </View>
          </View>
        </Pressable>
      )}

      {/* Confirmed Delivery Destination */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.badgeRow}>
            <AppIcon name="map-pin" size={13} color={colors.accent} />
            <AppText variant="caption" weight="heavy" color={colors.primary} style={styles.badgeText}>
              DELIVERING TO
            </AppText>
          </View>
          <Pressable onPress={() => router.push('/location')}>
            <AppText variant="caption" weight="bold" color={colors.accent}>
              Change
            </AppText>
          </Pressable>
        </View>

        <AppText variant="body" weight="bold" color={colors.primary}>
          {deliveryLocation?.label || selectedAddress?.label || 'Home'} • {deliveryLocation?.area || selectedAddress?.area || ''}
        </AppText>
        <AppText variant="caption" color={colors.textSecondary} style={styles.addressLine}>
          {formattedAddress}
        </AppText>

        {/* Receiver Details */}
        <View style={styles.receiverLine}>
          <AppIcon name="user" size={12} color={colors.textSecondary} />
          <AppText variant="caption" weight="medium" color={colors.textPrimary} style={{ marginLeft: 6 }}>
            Receiver:{' '}
            {receiverName ? (
              <AppText variant="caption" weight="bold" color={colors.textPrimary}>{receiverName} </AppText>
            ) : null}
            {receiverPhone ? (receiverName ? `(+91 ${receiverPhone})` : `+91 ${receiverPhone}`) : ''}
          </AppText>
        </View>

        {/* Info line if delivery location is >5 km away from physical device */}
        {isFarAway && (
          <View style={styles.farAwayWarningLine}>
            <AppIcon name="alert" size={12} color="#D97706" />
            <AppText variant="tiny" color="#92400E" style={{ marginLeft: 6, flex: 1 }}>
              You are ordering to a different location from where you are now (~{distanceDiffKm} km away).
            </AppText>
          </View>
        )}

        {selectedAddress?.deliveryInstructions ? (
          <AppText variant="tiny" color={colors.textMuted} style={styles.instructionsText}>
            Note: {selectedAddress.deliveryInstructions}
          </AppText>
        ) : null}
      </View>

      {/* Assigned Macra Kitchen Card */}
      <View style={styles.kitchenCard}>
        <View style={styles.kitchenTopRow}>
          <View style={styles.statusDot} />
          <AppText variant="tiny" weight="heavy" color={colors.primary}>
            FULFILLING MACRA KITCHEN
          </AppText>
        </View>
        <AppText variant="title3" weight="heavy" color={colors.primary} style={styles.kitchenName}>
          {assignedKitchen?.name || 'Macra kitchen'}
        </AppText>
        <AppText variant="caption" color={colors.textSecondary}>
          {assignedKitchen?.estimatedDeliveryMinutes != null
            ? `Estimated prep & delivery: ~${assignedKitchen.estimatedDeliveryMinutes} mins`
            : 'Live prep & delivery estimate'}
        </AppText>
        <View style={styles.kitchenPillsRow}>
          <View style={styles.qualityPill}>
            <AppIcon name="zap" size={11} color={colors.accent} />
            <AppText variant="tiny" weight="bold" color={colors.primary} style={{ marginLeft: 4 }}>
              100% Cooked to Order
            </AppText>
          </View>
          <View style={styles.qualityPill}>
            <AppIcon name="shield" size={11} color={colors.secondary} />
            <AppText variant="tiny" weight="bold" color={colors.primary} style={{ marginLeft: 4 }}>
              Sealed Thermal Bag
            </AppText>
          </View>
        </View>
      </View>

      {/* Ordered Meals Summary */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <AppText variant="caption" weight="heavy" color={colors.textMuted}>
            ORDER SUMMARY ({items.length} DISHES)
          </AppText>
          <Pressable onPress={() => router.push('/cart')}>
            <AppText variant="caption" weight="bold" color={colors.forestGreen}>
              Edit Basket
            </AppText>
          </Pressable>
        </View>

        {items.map((item) => {
          const unitPrice = item.unitPrice != null ? item.unitPrice : item.product.price;
          return (
            <View key={item.cartItemId || item.id} style={styles.dishRow}>
              <View style={styles.dishQtyCol}>
                <AppText variant="caption" weight="bold" color={colors.forestGreen}>
                  {item.quantity}x
                </AppText>
              </View>
              <View style={styles.dishNameCol}>
                <AppText variant="bodySmall" weight="bold" color={colors.textPrimary}>
                  {item.product.name}
                </AppText>
                {item.customizations?.map((c) => (
                  <AppText key={c.id} variant="tiny" color={colors.textSecondary}>
                    • {c.name} {c.price > 0 ? `(+₹${c.price})` : ''}
                  </AppText>
                ))}
              </View>
              <AppText variant="bodySmall" weight="bold" color={colors.forestGreenDark}>
                ₹{unitPrice * item.quantity}
              </AppText>
            </View>
          );
        })}
      </View>

      {/* Applied Coupon Summary */}
      {appliedCoupon && (
        <View style={styles.appliedCouponCard}>
          <View style={styles.couponLeft}>
            <AppIcon name="tag" size={16} color={colors.accent} />
            <View style={styles.couponTextCol}>
              <AppText variant="caption" weight="bold" color={colors.primary}>
                Coupon {appliedCoupon.code} Applied
              </AppText>
              <AppText variant="tiny" color={colors.textSecondary}>
                Saving ₹{discountAmount} on this order
              </AppText>
            </View>
          </View>
          <Pressable onPress={() => router.push('/coupon')}>
            <AppText variant="tiny" weight="bold" color={colors.coral}>
              Change
            </AppText>
          </Pressable>
        </View>
      )}

      {/* Bill Breakdown Card */}
      <View style={styles.card}>
        <AppText variant="caption" weight="heavy" color={colors.textMuted} style={styles.billHeader}>
          PAYMENT SUMMARY (ESTIMATE)
        </AppText>

        <View style={styles.billLine}>
          <AppText variant="caption" color={colors.textPrimary}>
            Item Subtotal
          </AppText>
          <AppText variant="caption" weight="semibold">
            ₹{subtotal}
          </AppText>
        </View>

        {discountAmount > 0 && (
          <View style={styles.billLine}>
            <AppText variant="caption" color={colors.forestGreen}>
              Coupon Discount
            </AppText>
            <AppText variant="caption" weight="bold" color={colors.forestGreen}>
              - ₹{discountAmount}
            </AppText>
          </View>
        )}

        <View style={styles.billLine}>
          <AppText variant="caption" color={colors.textPrimary}>
            Delivery Fee
          </AppText>
          <AppText
            variant="caption"
            weight="semibold"
            color={deliveryFee === 0 ? colors.forestGreen : colors.textPrimary}
          >
            {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
          </AppText>
        </View>

        <View style={styles.billLine}>
          <AppText variant="caption" color={colors.textPrimary}>
            Packaging Fee
          </AppText>
          <AppText variant="caption" weight="semibold">
            ₹{packagingFee}
          </AppText>
        </View>

        <View style={styles.billLine}>
          <AppText variant="caption" color={colors.textPrimary}>
            Taxes (GST {Math.round((useCartStore.getState().billing?.gstRate ?? 0) * 1000) / 10}%)
          </AppText>
          <AppText variant="caption" weight="semibold">
            ₹{taxes}
          </AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.totalLine}>
          <AppText variant="body" weight="heavy" color={colors.forestGreenDark}>
            Total Payable
          </AppText>
          <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
            ₹{grandTotal}
          </AppText>
        </View>
      </View>

      <AuthSheet
        visible={showAuthSheet}
        onClose={() => setShowAuthSheet(false)}
        onSuccess={() => {
          setShowAuthSheet(false);
          executePaymentRevalidation();
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 110,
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
  errorBanner: {
    backgroundColor: '#FEE2E2',
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
  guestNoticeCard: {
    backgroundColor: colors.accentSoft,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(217, 119, 6, 0.25)',
  },
  guestNoticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs + 2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badgeText: {
    marginLeft: 4,
  },
  addressLine: {
    lineHeight: 18,
    marginTop: 2,
  },
  instructionsText: {
    marginTop: 4,
  },
  kitchenCard: {
    backgroundColor: colors.sageGreenLight,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.sageGreenMedium,
    marginBottom: spacing.md,
  },
  kitchenTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.forestGreen,
    marginRight: 6,
  },
  kitchenName: {
    marginBottom: 2,
  },
  kitchenPillsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  qualityPill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
  },
  dishRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  dishQtyCol: {
    width: 28,
  },
  dishNameCol: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  appliedCouponCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.sageGreenLight,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
    marginBottom: spacing.md,
  },
  couponLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  couponTextCol: {
    marginLeft: spacing.sm,
  },
  billHeader: {
    marginBottom: spacing.sm,
  },
  billLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.sm,
  },
  totalLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  footerPriceCol: {
    justifyContent: 'center',
    marginRight: 12,
  },
  footerLabel: {
    fontSize: 10,
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  footerAmount: {
    fontSize: 24,
    lineHeight: 28,
  },
  payBtn: {
    flex: 1,
    maxWidth: 230,
    height: 52,
  },
  receiverLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  farAwayWarningLine: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginTop: 8,
  },
});
