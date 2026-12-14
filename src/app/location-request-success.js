/**
 * Macra Food — Request Success (Screen 8)
 * Confirms receipt of customer's store expansion request with notification commitment.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
  PrimaryButton,
  SecondaryButton,
} from '../components';

export default function RequestSuccessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const area = params.area || 'your area';
  const phone = params.phone || 'your phone number';

  const handleExploreMenu = () => {
    router.replace('/home');
  };

  const handleChangeLocation = () => {
    router.replace('/location');
  };

  return (
    <ScreenContainer
      safeArea
      contentContainerStyle={styles.container}
      footer={
        <View style={styles.footer}>
          <PrimaryButton
            title="Choose Another Location"
            onPress={handleChangeLocation}
            size="large"
            style={styles.primaryBtn}
          />
          <SecondaryButton
            title="Explore Sample Menu"
            onPress={handleExploreMenu}
            size="large"
          />
        </View>
      }
    >
      <View style={styles.content}>
        {/* Success Icon */}
        <View style={styles.iconCircle}>
          <AppIcon name="award" size={36} color={colors.accent} />
        </View>

        <AppText variant="hero" weight="heavy" color={colors.primary} style={styles.title}>
          {params.alreadyRequested === 'true'
            ? 'You’ve already requested Macra in this area!'
            : 'You’re on our map!'}
        </AppText>
        <AppText variant="body" color={colors.textSecondary} align="center" style={styles.subtitle}>
          Thank you for helping us bring Macra closer to you. We’ve received your request for a Macra Pod in {area}.
        </AppText>

        {/* Confirmation Card */}
        <View style={styles.summaryCard}>
          <View style={styles.badgeRow}>
            <View style={styles.verifiedDot} />
            <AppText variant="tiny" weight="heavy" color={colors.primary}>
              STORE EXPANSION REQUEST ACTIVE
            </AppText>
          </View>

          <AppText variant="body" weight="heavy" color={colors.primary} style={styles.cardArea}>
            {[area, params.city].filter(Boolean).join(", ")}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary} style={styles.cardNote}>
            We've logged your request. Our culinary operations team reviews neighbourhood demand
            weekly to plan our next cloud kitchen launch.
          </AppText>

          <View style={styles.notifyRow}>
            <AppIcon name="phone" size={14} color={colors.accent} />
            <AppText variant="caption" weight="medium" color={colors.textPrimary} style={styles.notifyText}>
              We'll send an exclusive launch invite to{' '}
              <AppText variant="caption" weight="bold" color={colors.primary}>
                {phone}
              </AppText>
              .
            </AppText>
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
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
    borderWidth: 2,
    borderColor: colors.sageGreenMedium,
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
  summaryCard: {
    width: '100%',
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  verifiedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.forestGreen,
    marginRight: spacing.xs,
  },
  cardArea: {
    marginBottom: spacing.xs,
  },
  cardNote: {
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  notifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sageGreenLight,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
  },
  notifyText: {
    marginLeft: spacing.xs,
    flex: 1,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.cardBackground,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  primaryBtn: {
    marginBottom: spacing.sm,
  },
});

