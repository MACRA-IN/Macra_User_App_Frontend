/**
 * Macra Food — Payment Pending Screen (Screen 8)
 * Awaiting bank settlement confirmation with polling check and safety notices.
 */

import React, { useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  PrimaryButton,
  SecondaryButton,
  LoadingIndicator,
} from '../components';
import paymentRepository from '../repositories/paymentRepository';

export default function PaymentPendingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const [checking, setChecking] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const transactionId = params.transactionId || 'txn_pending_' + Date.now();
  const amount = params.amount || '0';
  const method = params.method || 'UPI';

  const handleCheckStatus = async () => {
    try {
      setChecking(true);
      setStatusMessage('Querying banking settlement switch...');

      const res = await paymentRepository.checkPaymentStatus(transactionId);
      if (res.status === 'CAPTURED') {
        router.replace({
          pathname: '/payment-success',
          params: {
            transactionId: res.transactionId,
            method,
            amount,
            bankRef: 'REF' + Date.now(),
          },
        });
      } else {
        setStatusMessage('Payment status is still pending with your bank. Please check again in a moment.');
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <ScreenContainer
      safeArea
      contentContainerStyle={styles.container}
      footer={
        <View style={styles.footerBar}>
          <PrimaryButton
            title="Check Payment Status"
            onPress={handleCheckStatus}
            loading={checking}
            size="large"
            style={styles.primaryBtn}
          />
          <SecondaryButton
            title="Return to Home"
            onPress={() => router.replace('/home')}
            size="large"
          />
        </View>
      }
    >
      <View style={styles.content}>
        {/* Amber Clock Icon */}
        <View style={styles.iconCircle}>
          <AppText variant="hero">⏳</AppText>
        </View>

        <AppText variant="hero" weight="heavy" color="#92400E" style={styles.title}>
          Payment Pending
        </AppText>
        <AppText variant="body" color={colors.textSecondary} align="center" style={styles.subtitle}>
          Your bank has received the request and is authorizing the transfer of ₹{amount}.
        </AppText>

        {/* Transaction Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.amberDot} />
            <AppText variant="tiny" weight="heavy" color="#92400E">
              AUTHORIZATION IN PROGRESS
            </AppText>
          </View>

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
              Payment Mode:
            </AppText>
            <AppText variant="caption" weight="bold" color={colors.textPrimary}>
              {method}
            </AppText>
          </View>

          <View style={styles.infoRow}>
            <AppText variant="caption" color={colors.textMuted}>
              Amount:
            </AppText>
            <AppText variant="body" weight="heavy" color={colors.forestGreen}>
              ₹{amount}
            </AppText>
          </View>

          <View style={styles.warningBox}>
            <AppText variant="tiny" color="#92400E" style={styles.warningText}>
              ℹ️ Please do not submit another payment immediately. If funds have been debited from
              your account, they will automatically reconcile or refund within 24-48 business hours.
            </AppText>
          </View>
        </View>

        {statusMessage ? (
          <AppText variant="caption" color={colors.forestGreen} align="center" style={styles.statusMsg}>
            {statusMessage}
          </AppText>
        ) : null}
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
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FEF3C7',
    borderWidth: 2,
    borderColor: '#FCD34D',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    marginBottom: spacing.xs,
  },
  subtitle: {
    marginBottom: spacing.xl,
    lineHeight: 22,
    paddingHorizontal: spacing.sm,
  },
  summaryCard: {
    width: '100%',
    backgroundColor: '#FFFBEB',
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: spacing.lg,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  amberDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D97706',
    marginRight: 6,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  warningBox: {
    marginTop: spacing.md,
    backgroundColor: '#FEF3C7',
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
  warningText: {
    lineHeight: 16,
  },
  statusMsg: {
    marginTop: spacing.sm,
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

