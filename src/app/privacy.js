/**
 * Privacy Policy Screen
 * Figma reference: 96:3066
 * Customer privacy policies, data governance, and regulatory disclosures.
 */

import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import { ScreenContainer, AppText, AppIcon } from '../components';

export default function PrivacyPolicyScreen() {
  const router = useRouter();

  return (
    <ScreenContainer scrollable safeArea contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <AppIcon name="arrow-left" size={18} color={colors.primary} />
        </Pressable>
        <AppText variant="h3" weight="bold" color={colors.textPrimary}>
          Privacy Policy
        </AppText>
        <View style={{ width: 50 }} />
      </View>

      {/* Demo Disclaimer Badge */}
      <View style={styles.disclaimerCard}>
        <AppText variant="caption" weight="bold" color={colors.forestGreen} style={styles.disclaimerTag}>
          POLICY DEMO NOTICE
        </AppText>
        <AppText variant="caption" color={colors.textSecondary} style={styles.disclaimerText}>
          This document represents the standard customer data privacy policy framework for MACRA (operated by JUNE LABS PRIVATE LIMITED). Final legal policies will be ratified and published by legal counsel prior to commercial launch.
        </AppText>
      </View>

      <AppText variant="caption" color={colors.textMuted} style={styles.effectiveDate}>
        Effective Date: October 30, 2026 • Version 1.0 (Hyderabad)
      </AppText>

      {/* Policy Content */}
      <View style={styles.contentCard}>
        <View style={styles.section}>
          <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.sectionHeading}>
            1. Overview & Commitment
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={styles.bodyText}>
            MACRA ("we", "us", or "our", operated by JUNE LABS PRIVATE LIMITED) operates a direct culinary and nutritious meal fulfillment service. We are committed to safeguarding your personal data and ensuring transparent privacy practices. This Privacy Policy describes how we collect, store, and process customer information across our mobile application.
          </AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.sectionHeading}>
            2. Information We Collect
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={styles.bodyText}>
            To fulfill your meal orders and assign the appropriate cloud kitchen hub, we collect:
          </AppText>
          <View style={styles.bulletList}>
            <AppText variant="body" color={colors.textSecondary} style={styles.bulletItem}>
              • <AppText weight="bold" color={colors.textPrimary}>Account Information:</AppText> Full name, registered mobile phone number, and optional email address.
            </AppText>
            <AppText variant="body" color={colors.textSecondary} style={styles.bulletItem}>
              • <AppText weight="bold" color={colors.textPrimary}>Delivery Coordinates:</AppText> Delivery address details, building names, street landmarks, and GPS latitude/longitude.
            </AppText>
            <AppText variant="body" color={colors.textSecondary} style={styles.bulletItem}>
              • <AppText weight="bold" color={colors.textPrimary}>Nutritional Goals:</AppText> Optional dietary preferences (e.g., High Protein, Keto, Low Carb) used solely to tailor in-app menu recommendations.
            </AppText>
            <AppText variant="body" color={colors.textSecondary} style={styles.bulletItem}>
              • <AppText weight="bold" color={colors.textPrimary}>Device Identifiers:</AppText> App version, OS type, and unique push notification tokens for order tracking.
            </AppText>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.sectionHeading}>
            3. Automatic Kitchen Routing & Data Isolation
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={styles.bodyText}>
            MACRA uses an automated backend algorithm to map your delivery coordinates to the closest available MACRA kitchen hub. Cloud kitchen cooking staff only receive product preparation tickets and packaging tags. Personal financial details and account credentials are never exposed to kitchen personnel.
          </AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.sectionHeading}>
            4. Payment Security & PCI-DSS
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={styles.bodyText}>
            All transactions on MACRA are 100% digital and cashless (UPI, Cards, Net Banking). MACRA does not store complete credit card numbers or UPI MPINs on our application servers. Payments are processed securely via PCI-DSS compliant banking aggregators using 256-bit SSL encryption.
          </AppText>
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.sectionHeading}>
            5. Customer Rights & Inquiries
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={styles.bodyText}>
            You have the right to inspect, update, or request the deletion of your account profile at any time. For privacy inquiries or data governance requests, please contact our Data Protection Officer at:
          </AppText>
          <View style={styles.contactCard}>
            <AppText variant="caption" weight="bold" color={colors.forestGreen}>
              Macra Privacy & Grievance Desk
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
              Email: privacy@macra.in • Hyderabad, Telangana 500081
            </AppText>
          </View>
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
  bulletList: {
    marginTop: spacing.xs,
    gap: spacing.xs,
  },
  bulletItem: {
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.lg,
  },
  contactCard: {
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.md,
    borderRadius: radius.md,
    marginTop: spacing.md,
  },
});

