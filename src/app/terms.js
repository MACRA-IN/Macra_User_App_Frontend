/**
 * Terms & Conditions Screen
 * Figma reference: 96:3115
 * Terms of Service, online ordering agreements, kitchen fulfillment constraints, and policies.
 */

import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import { ScreenContainer, AppText, AppIcon } from '../components';

export default function TermsScreen() {
  const router = useRouter();

  return (
    <ScreenContainer scrollable safeArea contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <AppIcon name="arrow-left" size={18} color={colors.primary} />
        </Pressable>
        <AppText variant="h3" weight="bold" color={colors.textPrimary}>
          Terms & Conditions
        </AppText>
        <View style={{ width: 50 }} />
      </View>

      {/* Demo Notice */}
      <View style={styles.disclaimerCard}>
        <AppText variant="caption" weight="bold" color={colors.forestGreen} style={styles.disclaimerTag}>
          TERMS DEMO NOTICE
        </AppText>
        <AppText variant="caption" color={colors.textSecondary} style={styles.disclaimerText}>
          These terms represent the customer ordering and fulfillment agreement for MACRA (operated by JUNE LABS PRIVATE LIMITED). Binding terms of service will be formally issued prior to official platform launch.
        </AppText>
      </View>

      <AppText variant="caption" color={colors.textMuted} style={styles.effectiveDate}>
        Effective Date: October 30, 2026 • Version 1.0 (Hyderabad)
      </AppText>

      {/* Terms Body */}
      <View style={styles.contentCard}>
        <View style={styles.section}>
          <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.sectionHeading}>
            1. Nature of the Platform
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={styles.bodyText}>
            MACRA (operated by JUNE LABS PRIVATE LIMITED) is a proprietary, direct-to-consumer clean food brand operating dedicated cloud kitchen hubs in Hyderabad. MACRA is <AppText weight="bold" color={colors.textPrimary}>not a third-party restaurant aggregator or marketplace</AppText>. All meals, nutritional recipes, and culinary preparations are controlled and fulfilled centrally by MACRA.
          </AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.sectionHeading}>
            2. Automatic Kitchen Assignment
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={styles.bodyText}>
            To guarantee food temperature, peak freshness, and minimal delivery transit time, our system <AppText weight="bold" color={colors.textPrimary}>automatically assigns</AppText> the nearest operational kitchen hub based on your delivery coordinates. Customers cannot manually override kitchen selection. Meals cannot be combined across different kitchen hubs in a single order.
          </AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.sectionHeading}>
            3. Payment Terms & Cashless Policy
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={styles.bodyText}>
            Macra operates on a 100% cashless, digital payment model. Supported payment methods include UPI (Google Pay, PhonePe, Paytm), Debit/Credit Cards, and Net Banking. <AppText weight="bold" color={colors.coral}>Cash on Delivery (COD) is strictly unavailable</AppText> on our platform.
          </AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.sectionHeading}>
            4. Cancellations & Modifications
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={styles.bodyText}>
            Because all meals are freshly prepared upon receipt of payment, orders cannot be cancelled or altered once the cloud kitchen commences meal preparation. In the rare event that a kitchen cannot fulfill an item due to capacity or ingredient constraints, a full refund is immediately credited to the source payment method.
          </AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.sectionHeading}>
            5. Nutritional Metrics & Allergen Guidance
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={styles.bodyText}>
            Macra calculates protein, carbohydrate, fat, and calorie counts using standard culinary formulation standards. While we follow strict food hygiene protocols, our cloud kitchens handle nuts, dairy, eggs, and seeds. Customers with severe dietary allergies must review full ingredient disclosures prior to ordering.
          </AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.sectionHeading}>
            6. Governing Law & Jurisdiction
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={styles.bodyText}>
            These Terms of Service are governed by and construed under the laws of the Republic of India. Any disputes arising out of or related to these terms shall be subject to the exclusive jurisdiction of the competent courts of Hyderabad, Telangana.
          </AppText>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.screenPadding,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  backBtn: {
    paddingVertical: spacing.xs,
  },
  disclaimerCard: {
    backgroundColor: colors.forestGreenSurface,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.sageGreenLight,
    marginBottom: spacing.xs,
  },
  disclaimerTag: {
    marginBottom: spacing.xxs,
    letterSpacing: 0.5,
  },
  disclaimerText: {
    lineHeight: 18,
  },
  effectiveDate: {
    marginBottom: spacing.lg,
  },
  contentCard: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.xxl,
  },
  section: {
    paddingVertical: spacing.xs,
  },
  sectionHeading: {
    marginBottom: spacing.xs,
  },
  bodyText: {
    lineHeight: 22,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.lg,
  },
});

