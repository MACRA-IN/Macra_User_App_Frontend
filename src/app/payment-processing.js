/**
 * Macra Food — Payment Processing Screen (Screen 7)
 * Multi-step animated banking authorization gateway interaction.
 *
 * IMPORTANT ARCHITECTURAL RULE:
 * Maintains strict separation between payment gateway processing and order state.
 */

import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, Animated, Easing, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import { animeEasings } from '../theme/motion';
import { ScreenContainer, AppText, AppLogo, AppIcon } from '../components';
import paymentRepository from '../repositories/paymentRepository';

const GATEWAY_STEPS = [
  'Establishing 256-bit encrypted banking session...',
  'Awaiting customer payment authorization...',
  'Verifying settlement response from gateway...',
];

export default function PaymentProcessingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const [activeStep, setActiveStep] = useState(0);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const method = params.method || 'UPI';
  const amount = params.amount || '0';
  const simulationMode = params.simulationMode || 'SUCCESS';

  useEffect(() => {
    // Pulse animation powered by Anime.js inOutSine
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.18,
          duration: 800,
          easing: animeEasings.inOutSine,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          easing: animeEasings.inOutSine,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    pulseLoop.start();

    // Step progression
    const t1 = setTimeout(() => setActiveStep(1), 700);
    const t2 = setTimeout(() => setActiveStep(2), 1500);
    const t3 = setTimeout(() => executeGatewayTransaction(), 2300);

    return () => {
      pulseLoop.stop();
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  const executeGatewayTransaction = async () => {
    try {
      const paymentRes = await paymentRepository.processOnlinePayment({
        method,
        amount: parseFloat(amount),
        simulationMode,
      });

      if (paymentRes.status === 'CAPTURED') {
        router.replace({
          pathname: '/payment-success',
          params: {
            transactionId: paymentRes.transactionId,
            method: paymentRes.method,
            amount: paymentRes.amount.toString(),
            bankRef: paymentRes.bankRef || 'REF' + Date.now(),
          },
        });
      } else if (paymentRes.status === 'PENDING') {
        router.replace({
          pathname: '/payment-pending',
          params: {
            transactionId: paymentRes.transactionId,
            method: paymentRes.method,
            amount: paymentRes.amount.toString(),
            message: paymentRes.message,
          },
        });
      } else {
        // FAILED
        router.replace({
          pathname: '/payment-failed',
          params: {
            transactionId: paymentRes.transactionId,
            method: paymentRes.method,
            amount: paymentRes.amount.toString(),
            error: paymentRes.error || 'Payment was declined by issuing bank.',
          },
        });
      }
    } catch (err) {
      router.replace({
        pathname: '/payment-failed',
        params: {
          transactionId: 'txn_err_' + Date.now(),
          method,
          amount,
          error: err.message || 'Payment gateway connection interrupted.',
        },
      });
    }
  };

  return (
    <ScreenContainer
      safeArea
      contentContainerStyle={styles.container}
    >
      <View style={styles.content}>
        {/* Radar Pulse Animation */}
        <View style={styles.radarContainer}>
          <Animated.View
            style={[
              styles.radarRingOuter,
              { transform: [{ scale: pulseAnim }], opacity: 0.25 },
            ]}
          />
          <Animated.View
            style={[
              styles.radarRingMiddle,
              { transform: [{ scale: pulseAnim }], opacity: 0.45 },
            ]}
          />
          <View style={styles.radarCore}>
            <AppIcon name="lock" size={24} color={colors.accent} />
          </View>
        </View>

        {/* Headings */}
        <AppText variant="hero" weight="heavy" color={colors.primary} style={styles.title}>
          Processing Payment
        </AppText>
        <AppText variant="body" color={colors.textSecondary} align="center" style={styles.subtitle}>
          Authorizing ₹{amount} via {method}... Please do not close or refresh this screen.
        </AppText>

        {/* Progress Checklist */}
        <View style={styles.checklistCard}>
          {GATEWAY_STEPS.map((stepText, idx) => {
            const isCompleted = activeStep > idx;
            const isCurrent = activeStep === idx;

            return (
              <View key={stepText} style={styles.stepRow}>
                <View
                  style={[
                    styles.stepBadge,
                    isCompleted && styles.stepBadgeDone,
                    isCurrent && styles.stepBadgeActive,
                  ]}
                >
                  {isCompleted ? (
                    <AppIcon name="check" size={11} color="#FFFFFF" />
                  ) : (
                    <AppText
                      variant="tiny"
                      weight="bold"
                      color={isCurrent ? colors.primary : colors.textMuted}
                    >
                      {idx + 1}
                    </AppText>
                  )}
                </View>
                <AppText
                  variant="caption"
                  weight={isCurrent ? 'bold' : 'medium'}
                  color={
                    isCompleted
                      ? colors.primary
                      : isCurrent
                      ? colors.textPrimary
                      : colors.textMuted
                  }
                  style={styles.stepLabel}
                >
                  {stepText}
                </AppText>
              </View>
            );
          })}
        </View>

        <View style={styles.securityBadgeRow}>
          <AppIcon name="shield" size={12} color={colors.secondary} />
          <AppText variant="tiny" color={colors.textMuted} style={{ marginLeft: 5 }}>
            PCI-DSS Level 1 Compliant Gateway Session
          </AppText>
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
  radarContainer: {
    width: 140,
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
    position: 'relative',
  },
  radarRingOuter: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: colors.sageGreen,
  },
  radarRingMiddle: {
    position: 'absolute',
    width: 95,
    height: 95,
    borderRadius: 47.5,
    backgroundColor: colors.sageGreenMedium,
  },
  radarCore: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.forestGreen,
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
  checklistCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  stepBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  stepBadgeActive: {
    backgroundColor: colors.sageGreenLight,
    borderWidth: 1.5,
    borderColor: colors.forestGreen,
  },
  stepBadgeDone: {
    backgroundColor: colors.forestGreen,
  },
  stepLabel: {
    flex: 1,
  },
  securityBadgeRow: {
    marginTop: spacing.xl,
  },
});

