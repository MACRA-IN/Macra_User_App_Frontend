/**
 * Macra Food — Location Success (Screen 5)
 * Confirms delivery address, showcases automatically assigned kitchen,
 * and enforces cart protection when kitchen assignments change.
 */

import React, { useState } from 'react';
import { View, StyleSheet, Pressable, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
  PrimaryButton,
  SecondaryButton,
} from '../components';
import useCustomerStore from '../store/useCustomerStore';
import useCartStore from '../store/useCartStore';

export default function LocationSuccessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { selectedLocation, selectedAddress, assignedKitchen, previousKitchenId } =
    useCustomerStore();
  const { checkKitchenMismatch, getItemCount, clearCart, setCartKitchenId, cartKitchenId } =
    useCartStore();

  const [cartAlertDismissed, setCartAlertDismissed] = useState(false);

  const kitchenName = params.kitchenName || assignedKitchen?.name || 'Assigned Kitchen';
  const hubName = params.hubName || assignedKitchen?.hubName || '';
  const deliveryMins = params.deliveryMins || assignedKitchen?.estimatedDeliveryMinutes || '';
  const targetKitchenId = params.kitchenId || assignedKitchen?.id || '';

  // Check if kitchen assignment conflicts with existing cart
  const cartItemCount = getItemCount();
  const hasKitchenMismatch =
    !cartAlertDismissed &&
    cartItemCount > 0 &&
    cartKitchenId &&
    cartKitchenId !== targetKitchenId;

  const handleClearCartAndProceed = () => {
    clearCart();
    setCartKitchenId(targetKitchenId);
    setCartAlertDismissed(true);
    router.replace('/home');
  };

  const handleRevertAddress = () => {
    // Revert back to previous location
    router.replace('/location');
  };

  const handleProceedToHome = () => {
    setCartKitchenId(targetKitchenId);
    router.replace('/home');
  };

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.container}
      footer={
        <View style={styles.footer}>
          {hasKitchenMismatch ? (
            <View style={styles.conflictActionCol}>
              <PrimaryButton
                title="Clear Cart & View New Menu"
                onPress={handleClearCartAndProceed}
                size="large"
                style={styles.primaryBtn}
              />
              <SecondaryButton
                title="Keep Previous Address & Cart"
                onPress={handleRevertAddress}
                size="large"
              />
            </View>
          ) : (
            <PrimaryButton
              title="Proceed to Menu"
              onPress={handleProceedToHome}
              size="large"
            />
          )}
        </View>
      }
    >
      {/* Success Badge */}
      <View style={styles.successHeader}>
        <View style={styles.checkCircle}>
          <AppIcon name="check" size={32} color="#FFFFFF" />
        </View>
        <AppText variant="title1" weight="heavy" color={colors.primary} style={styles.successTitle}>
          Location Verified!
        </AppText>
        <AppText variant="body" color={colors.textSecondary} align="center">
          Your delivery area is actively served with fresh, hot meals.
        </AppText>
      </View>

      {/* Cart Protection Conflict Alert */}
      {hasKitchenMismatch && (
        <View style={styles.mismatchCard}>
          <View style={styles.mismatchHeaderRow}>
            <AppIcon name="alert" size={16} color={colors.error} />
            <AppText variant="body" weight="heavy" color={colors.error} style={styles.mismatchTitle}>
              Cart & Kitchen Assignment Notice
            </AppText>
          </View>
          <AppText variant="caption" color={colors.textPrimary} style={styles.mismatchBody}>
            You have {cartItemCount} item(s) in your basket from a different Macra Kitchen hub.
            Macra meals are cooked fresh in batches per hub.
          </AppText>
          <AppText variant="tiny" weight="bold" color={colors.error}>
            Please clear your existing basket to order from {hubName}.
          </AppText>
        </View>
      )}

      {/* Confirmed Delivery Address Card */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <AppText variant="caption" weight="bold" color={colors.textMuted}>
            CONFIRMED DELIVERY ADDRESS
          </AppText>
          <Pressable onPress={() => router.push('/location')}>
            <AppText variant="caption" weight="bold" color={colors.accent}>
              Change
            </AppText>
          </Pressable>
        </View>

        <View style={styles.addressRow}>
          <View style={styles.pinCircle}>
            <AppIcon name="home" size={16} color={colors.accent} />
          </View>
          <View style={styles.addressTextContent}>
            <AppText variant="body" weight="heavy" color={colors.primary}>
              {selectedAddress?.label || 'Home'} • {selectedAddress?.area || params.area || selectedLocation?.area}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} style={styles.addressLine}>
              {selectedAddress?.formattedAddress ||
                params.addressLine ||
                selectedLocation?.addressLine ||
                ''}
            </AppText>
            {selectedAddress?.deliveryInstructions ? (
              <AppText variant="tiny" color={colors.textMuted} style={styles.instructionsText}>
                Note: {selectedAddress.deliveryInstructions}
              </AppText>
            ) : null}
          </View>
        </View>
      </View>

      {/* Auto-Assigned Kitchen Card */}
      <View style={styles.kitchenCard}>
        <View style={styles.kitchenHeaderRow}>
          <View style={styles.statusDot} />
          <AppText variant="tiny" weight="heavy" color={colors.primary}>
            AUTOMATICALLY ALLOCATED KITCHEN
          </AppText>
        </View>

        <View style={styles.kitchenBody}>
          <AppText variant="title2" weight="heavy" color={colors.primary}>
            {kitchenName}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary} style={styles.hubSubtitle}>
            {[hubName ? `Serving ${hubName} corridor` : null, deliveryMins ? `Estimated delivery ~${deliveryMins} mins` : null]
              .filter(Boolean)
              .join(' • ')}
          </AppText>

          <View style={styles.featuresRow}>
            <View style={styles.featPill}>
              <AppIcon name="zap" size={11} color={colors.accent} />
              <AppText variant="tiny" weight="bold" color={colors.primary} style={{ marginLeft: 4 }}>
                Fresh Cook to Order
              </AppText>
            </View>
            <View style={styles.featPill}>
              <AppIcon name="shield" size={11} color={colors.secondary} />
              <AppText variant="tiny" weight="bold" color={colors.primary} style={{ marginLeft: 4 }}>
                Smart Dispatch
              </AppText>
            </View>
            <View style={styles.featPill}>
              <AppIcon name="package" size={11} color={colors.primary} />
              <AppText variant="tiny" weight="bold" color={colors.primary} style={{ marginLeft: 4 }}>
                Hot Bag Transit
              </AppText>
            </View>
          </View>
        </View>

        <View style={styles.kitchenFooter}>
          <AppText variant="tiny" color={colors.textMuted} style={styles.kitchenRuleNote}>
            ℹ️ To maintain strict nutritional integrity and rapid delivery, Macra automatically
            routes orders to the best operational kitchen. Customers cannot manually change kitchens.
          </AppText>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  successHeader: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  checkCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.forestGreen,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
    shadowColor: colors.forestGreen,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  successTitle: {
    marginBottom: spacing.xs,
  },
  mismatchCard: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  mismatchHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  mismatchTitle: {
    marginLeft: spacing.xs,
  },
  mismatchBody: {
    marginBottom: spacing.xs,
  },
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  pinCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  addressTextContent: {
    flex: 1,
  },
  addressLine: {
    marginTop: 2,
    lineHeight: 18,
  },
  instructionsText: {
    marginTop: spacing.xs,
  },
  kitchenCard: {
    backgroundColor: colors.sageGreenLight,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.sageGreenMedium,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  kitchenHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.forestGreen,
    marginRight: spacing.xs,
  },
  kitchenBody: {
    marginBottom: spacing.md,
  },
  hubSubtitle: {
    marginTop: 2,
    marginBottom: spacing.md,
  },
  featuresRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  featPill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
  },
  kitchenFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.sageGreenMedium,
    paddingTop: spacing.sm,
  },
  kitchenRuleNote: {
    lineHeight: 16,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.cardBackground,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  conflictActionCol: {
    gap: spacing.sm,
  },
  primaryBtn: {
    marginBottom: 0,
  },
});

