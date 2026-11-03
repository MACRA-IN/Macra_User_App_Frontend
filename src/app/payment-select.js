/**
 * Macra Food — Payment Method Selection Screen (Screen 6)
 * Online-only payment gateway method selection with developer testing simulation modes.
 *
 * NOTE: Macra strictly disallows Cash on Delivery (COD).
 */

import React, { useState } from 'react';
import { View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
  PrimaryButton,
} from '../components';
import useCartStore from '../store/useCartStore';

const PAYMENT_METHODS = [
  {
    id: 'UPI',
    name: 'UPI Instant Pay',
    subtitle: 'Google Pay, PhonePe, Paytm, BHIM, QR',
    iconName: 'zap',
    popular: true,
  },
  {
    id: 'CARDS',
    name: 'Credit / Debit Card',
    subtitle: 'Visa, MasterCard, RuPay, Corporate Cards',
    iconName: 'credit-card',
    popular: false,
  },
  {
    id: 'NET_BANKING',
    name: 'Net Banking',
    subtitle: 'HDFC, ICICI, SBI, Axis, Kotak & 50+ Banks',
    iconName: 'briefcase',
    popular: false,
  },
];

const SIMULATION_MODES = [
  { id: 'SUCCESS', label: 'Simulate Success (Default)' },
  { id: 'FAILURE', label: 'Simulate Bank Decline' },
  { id: 'PENDING', label: 'Simulate Awaiting Authorization' },
];

export default function PaymentSelectScreen() {
  const router = useRouter();
  const { getGrandTotal } = useCartStore();

  const [selectedMethod, setSelectedMethod] = useState('UPI');
  const [simulationMode, setSimulationMode] = useState('SUCCESS');

  const grandTotal = getGrandTotal();

  const handleProceedToGateway = () => {
    router.push({
      pathname: '/payment-processing',
      params: {
        method: selectedMethod,
        amount: grandTotal.toString(),
        simulationMode,
      },
    });
  };

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.container}
      header={
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.headerTitles}>
            <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
              Select Payment
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Step 2 of 2 • Secure Payment Portal
            </AppText>
          </View>
        </View>
      }
      footer={
        <View style={styles.footerBar}>
          <PrimaryButton
            title={`Pay ₹${grandTotal} via ${selectedMethod}`}
            onPress={handleProceedToGateway}
            size="large"
          />
        </View>
      }
    >
      {/* 100% Cashless Assurance Banner */}
      <View style={styles.cashlessBanner}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
          <AppIcon name="shield" size={13} color={colors.primary} />
          <AppText variant="caption" weight="bold" color={colors.primary}>
            100% Cashless Platform
          </AppText>
        </View>
        <AppText variant="tiny" color={colors.textSecondary} style={styles.bannerSub}>
          Macra prepares freshly tailored meals exclusively via prepaid online payments.
          Cash on Delivery is unsupported for zero-contact hygiene.
        </AppText>
      </View>

      {/* Methods List */}
      <View style={styles.methodsSection}>
        <AppText variant="caption" weight="heavy" color={colors.textMuted} style={styles.sectionHeader}>
          PAYMENT OPTIONS
        </AppText>

        {PAYMENT_METHODS.map((method) => {
          const isSelected = selectedMethod === method.id;

          return (
            <Pressable
              key={method.id}
              onPress={() => setSelectedMethod(method.id)}
              style={[
                styles.methodCard,
                isSelected && styles.methodCardSelected,
              ]}
            >
              <View style={styles.methodIconCircle}>
                <AppIcon name={method.iconName} size={18} color={isSelected ? colors.accent : colors.primary} />
              </View>

              <View style={styles.methodTextCol}>
                <View style={styles.methodTitleRow}>
                  <AppText variant="body" weight="heavy" color={colors.forestGreenDark}>
                    {method.name}
                  </AppText>
                  {method.popular && (
                    <View style={styles.popularPill}>
                      <AppText variant="tiny" weight="bold" color={colors.forestGreen}>
                        POPULAR
                      </AppText>
                    </View>
                  )}
                </View>
                <AppText variant="caption" color={colors.textSecondary}>
                  {method.subtitle}
                </AppText>
              </View>

              {/* Radio indicator */}
              <View style={[styles.radioCircle, isSelected && styles.radioActive]}>
                {isSelected && <View style={styles.radioDot} />}
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Developer Testing Simulation Control */}
      <View style={styles.devCard}>
        <AppText variant="tiny" weight="bold" color={colors.textMuted} style={styles.devHeader}>
          [DEVELOPER TESTING GATEWAY SIMULATOR]
        </AppText>
        <View style={styles.simPillsRow}>
          {SIMULATION_MODES.map((mode) => {
            const isActive = simulationMode === mode.id;
            return (
              <Pressable
                key={mode.id}
                onPress={() => setSimulationMode(mode.id)}
                style={[
                  styles.simPill,
                  isActive && styles.simPillActive,
                ]}
              >
                <AppText
                  variant="tiny"
                  weight={isActive ? 'bold' : 'normal'}
                  color={isActive ? colors.forestGreen : colors.textSecondary}
                >
                  {mode.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 100,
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
  cashlessBanner: {
    backgroundColor: colors.sageGreenLight,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
    marginBottom: spacing.lg,
  },
  bannerSub: {
    marginTop: 2,
    lineHeight: 16,
  },
  methodsSection: {
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    marginBottom: spacing.sm,
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  methodCardSelected: {
    borderColor: colors.forestGreen,
    backgroundColor: '#F8FCF8',
  },
  methodIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  methodTextCol: {
    flex: 1,
  },
  methodTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  popularPill: {
    backgroundColor: colors.sageGreenLight,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.xs,
    marginLeft: spacing.sm,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
  },
  radioActive: {
    borderColor: colors.forestGreen,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.forestGreen,
  },
  devCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  devHeader: {
    marginBottom: spacing.xs,
  },
  simPillsRow: {
    gap: 6,
  },
  simPill: {
    paddingVertical: 6,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  simPillActive: {
    borderColor: colors.forestGreen,
    backgroundColor: colors.sageGreenLight,
  },
  footerBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});

