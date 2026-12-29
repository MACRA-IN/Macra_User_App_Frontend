/**
 * Notification Preferences Screen
 * Figma reference: 96:2842
 * Toggle channel preferences for order, payment, delivery, and promo notifications.
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable, Switch, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import { ScreenContainer, AppText, AppIcon, PrimaryButton } from '../components';
import notificationRepository from '../repositories/notificationRepository';

export default function NotificationPreferencesScreen() {
  const router = useRouter();

  const [orderUpdates, setOrderUpdates] = useState(true);
  const [paymentUpdates, setPaymentUpdates] = useState(true);
  const [deliveryUpdates, setDeliveryUpdates] = useState(true);
  const [offersAndPromotions, setOffersAndPromotions] = useState(true);
  const [generalAnnouncements, setGeneralAnnouncements] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    notificationRepository.getPreferences().then((prefs) => {
      if (prefs) {
        setOrderUpdates(prefs.orderUpdates);
        setPaymentUpdates(prefs.paymentUpdates);
        setDeliveryUpdates(prefs.deliveryUpdates);
        setOffersAndPromotions(prefs.offersAndPromotions);
        setGeneralAnnouncements(prefs.generalAnnouncements);
      }
    });
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    const result = await notificationRepository.updatePreferences({
      orderUpdates,
      paymentUpdates,
      deliveryUpdates,
      offersAndPromotions,
      generalAnnouncements,
    });
    setIsSaving(false);

    if (result.success) {
      setSavedSuccess(true);
      setTimeout(() => {
        setSavedSuccess(false);
        if (router.canGoBack()) router.back();
        else router.replace('/profile');
      }, 700);
    }
  };

  return (
    <ScreenContainer scrollable safeArea contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
          style={styles.backBtn}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <AppIcon name="arrow-left" size={18} color={colors.primary} />
        </Pressable>
        <AppText variant="h3" weight="bold" color={colors.textPrimary} align="center" style={styles.headerTitle}>
          Notification Settings
        </AppText>
        <View style={styles.headerSpacer} />
      </View>

      <AppText variant="body" color={colors.textSecondary} style={styles.subtitle}>
        Control which notifications and real-time culinary alerts you receive on your mobile device.
      </AppText>

      {/* Success banner */}
      {savedSuccess ? (
        <View style={styles.successBanner}>
          <AppIcon name="check" size={13} color={colors.primary} />
          <AppText variant="caption" weight="bold" color={colors.primary} style={{ marginLeft: 5, flex: 1 }}>
            Preferences saved successfully!
          </AppText>
        </View>
      ) : null}

      {/* Preferences Group 1: Essential Order Updates */}
      <View style={styles.sectionCard}>
        <AppText fixedScale variant="caption" weight="bold" color={colors.forestGreen} style={styles.sectionTag}>
          ESSENTIAL MEAL & DELIVERY UPDATES
        </AppText>

        <View style={styles.row}>
          <View style={styles.rowMeta}>
            <AppText variant="body" weight="semibold" color={colors.textPrimary}>
              Live Order Progress
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Real-time updates when your meal is accepted and cooking in the kitchen.
            </AppText>
          </View>
          <Switch
            value={orderUpdates}
            onValueChange={setOrderUpdates}
            trackColor={{ false: colors.border, true: colors.brandGreen }}
            thumbColor={colors.warmIvory}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <View style={styles.rowMeta}>
            <AppText variant="body" weight="semibold" color={colors.textPrimary}>
              Delivery & Rider Tracking
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Rider dispatch, estimated arrival alerts, and doorstep delivery notifications.
            </AppText>
          </View>
          <Switch
            value={deliveryUpdates}
            onValueChange={setDeliveryUpdates}
            trackColor={{ false: colors.border, true: colors.brandGreen }}
            thumbColor={colors.warmIvory}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <View style={styles.rowMeta}>
            <AppText variant="body" weight="semibold" color={colors.textPrimary}>
              Payment Confirmations
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Instant bank capture confirmations, receipts, and invoice links.
            </AppText>
          </View>
          <Switch
            value={paymentUpdates}
            onValueChange={setPaymentUpdates}
            trackColor={{ false: colors.border, true: colors.brandGreen }}
            thumbColor={colors.warmIvory}
          />
        </View>
      </View>

      {/* Preferences Group 2: Promotional & Community */}
      <View style={styles.sectionCard}>
        <AppText fixedScale variant="caption" weight="bold" color={colors.forestGreen} style={styles.sectionTag}>
          COMMUNITY & EXCLUSIVE OFFERS
        </AppText>

        <View style={styles.row}>
          <View style={styles.rowMeta}>
            <AppText variant="body" weight="semibold" color={colors.textPrimary}>
              Offers & Menu Drops
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Weekly high-protein discounts, coupon codes, and subscriber perks.
            </AppText>
          </View>
          <Switch
            value={offersAndPromotions}
            onValueChange={setOffersAndPromotions}
            trackColor={{ false: colors.border, true: colors.brandGreen }}
            thumbColor={colors.warmIvory}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <View style={styles.rowMeta}>
            <AppText variant="body" weight="semibold" color={colors.textPrimary}>
              General Announcements
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              New Hyderabad kitchen hub openings, holiday hours, and seasonal ingredients.
            </AppText>
          </View>
          <Switch
            value={generalAnnouncements}
            onValueChange={setGeneralAnnouncements}
            trackColor={{ false: colors.border, true: colors.brandGreen }}
            thumbColor={colors.warmIvory}
          />
        </View>
      </View>

      {/* Save Button */}
      <PrimaryButton
        title={isSaving ? 'Saving...' : 'Save Notification Preferences'}
        onPress={handleSave}
        disabled={isSaving}
        style={styles.saveBtn}
      />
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
    height: 40,
  },
  subtitle: {
    marginBottom: spacing.lg,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.success,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.lg,
  },
  sectionTag: {
    marginBottom: spacing.md,
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  rowMeta: {
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.md,
  },
  noticeBox: {
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.xl,
  },
  noticeText: {
  },
  saveBtn: {
    marginBottom: spacing.xxl,
  },
});

