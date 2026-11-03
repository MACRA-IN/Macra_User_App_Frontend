/**
 * Macra Food — Payment Failed Screen (Screen 10)
 * Transparent decline explanation with instant retry and basket retention.
 */

import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
  PrimaryButton,
  SecondaryButton,
} from '../components';

export default function PaymentFailedScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const errorMessage =
    params.error || 'Transaction was declined by your bank or the payment window timed out.';
  const transactionId = params.transactionId || 'txn_fail_' + Date.now();
  const amount = params.amount || '0';
  const method = params.method || 'Online Payment';

  const handleRetryPayment = () => {
    router.replace('/payment-select');
  };

  const handleBackToCart = () => {
    router.replace('/cart');
  };

  return (
    <ScreenContainer
      safeArea
      contentContainerStyle={styles.container}
      footer={
        <View style={styles.footerBar}>
          <PrimaryButton
            title="Retry Payment"
            onPress={handleRetryPayment}
            size="large"
            style={styles.primaryBtn}
          />
          <SecondaryButton
            title="Return to Basket"
            onPress={handleBackToCart}
            size="large"
          />
        </View>
      }
    >
      <View style={styles.content}>
        {/* Coral Cross Circle */}
        <View style={styles.crossCircle}>
          <AppIcon name="close" size={32} color="#FFFFFF" />
        </View>

        <AppText variant="hero" weight="heavy" color={colors.error} style={styles.title}>
          Payment Failed
        </AppText>
        <AppText variant="body" color={colors.textSecondary} align="center" style={styles.subtitle}>
          Your order could not be placed because the payment gateway declined authorization.
        </AppText>

        {/* Decline Summary Card */}
        <View style={styles.declineCard}>
          <View style={styles.headerRow}>
            <AppIcon name="alert" size={16} color={colors.error} />
            <AppText variant="body" weight="heavy" color={colors.error} style={styles.headerText}>
              Reason for Failure
            </AppText>
          </View>

          <AppText variant="caption" color={colors.textPrimary} style={styles.errorMsgText}>
            {errorMessage}
          </AppText>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <AppText variant="caption" color={colors.textMuted}>
              Transaction Reference:
            </AppText>
            <AppText variant="caption" weight="bold" color={colors.textPrimary}>
              {transactionId}
            </AppText>
          </View>

          <View style={styles.infoRow}>
            <AppText variant="caption" color={colors.textMuted}>
              Attempted Method:
            </AppText>
            <AppText variant="caption" weight="bold" color={colors.textPrimary}>
              {method}
            </AppText>
          </View>

          <View style={styles.infoRow}>
            <AppText variant="caption" color={colors.textMuted}>
              Attempted Amount:
            </AppText>
            <AppText variant="caption" weight="bold" color={colors.textPrimary}>
              ₹{amount}
            </AppText>
          </View>

          <View style={styles.assuranceBox}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
              <AppIcon name="shield" size={13} color={colors.primary} style={{ marginTop: 2 }} />
              <AppText variant="tiny" color={colors.textSecondary} style={styles.assuranceText}>
                Your basket items and customizations are safely preserved. You can switch to a
                different payment method (e.g. Cards or Net Banking) and retry immediately.
              </AppText>
            </View>
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  content: {
    alignItems: 'center',
  },
  crossCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.coral,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
    shadowColor: colors.coral,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  title: {
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  subtitle: {
    marginBottom: spacing.xl,
    lineHeight: 22,
    paddingHorizontal: spacing.sm,
  },
  declineCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    ...shadows.card,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  headerText: {
    marginLeft: spacing.xs,
  },
  errorMsgText: {
    lineHeight: 18,
    marginBottom: spacing.sm,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  assuranceBox: {
    marginTop: spacing.md,
    backgroundColor: colors.sageGreenLight,
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
  assuranceText: {
    lineHeight: 16,
  },
  footerBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  primaryBtn: {
    marginBottom: spacing.sm,
  },
});

