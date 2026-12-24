/**
 * MACRA — Account Settings Screen
 * Houses account preferences, legal links, and Delete Account (near the bottom).
 */

import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenContainer, AppIcon, AppText } from '../components';
import { colors, radius, shadows, spacing } from '../theme';
import useCustomerStore from '../store/useCustomerStore';
import { fontMetrics } from '../theme/typography';

export default function SettingsScreen() {
  const router = useRouter();
  const isAuthenticated = useCustomerStore((s) => s.isAuthenticated);
  const isGuest = useCustomerStore((s) => s.customer?.isGuest);
  const isLoggedIn = isAuthenticated && !isGuest;

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.container}
      header={
        <View style={styles.header}>
          <Pressable onPress={handleBack} style={styles.backBtn} hitSlop={8} accessibilityLabel="Go back">
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <AppText variant="heading" weight="bold" color={colors.textPrimary} style={styles.headerTitle}>
            Account Settings
          </AppText>
          <View style={styles.headerSpacer} />
        </View>
      }
    >
      <View style={styles.group}>
        <AppText variant="caption" weight="bold" color={colors.textMuted} style={styles.groupLabel}>
          ACCOUNT & PREFERENCES
        </AppText>
        <View style={styles.card}>
          {isLoggedIn && (
            <>
              <Pressable
                onPress={() => router.push('/profile-edit')}
                style={styles.row}
                accessibilityRole="button"
                accessibilityLabel="Edit Profile"
              >
                <View style={styles.rowLeft}>
                  <View style={styles.iconBox}>
                    <AppIcon name="edit" size={18} color={colors.primary} />
                  </View>
                  <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                    Edit Profile
                  </AppText>
                </View>
                <AppIcon name="chevron-right" size={16} color={colors.textMuted} />
              </Pressable>
              <View style={styles.divider} />
            </>
          )}

          <Pressable
            onPress={() => router.push('/notification-preferences')}
            style={styles.row}
            accessibilityRole="button"
            accessibilityLabel="Notification Preferences"
          >
            <View style={styles.rowLeft}>
              <View style={styles.iconBox}>
                <AppIcon name="bell" size={18} color={colors.primary} />
              </View>
              <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                Notification Preferences
              </AppText>
            </View>
            <AppIcon name="chevron-right" size={16} color={colors.textMuted} />
          </Pressable>
        </View>
      </View>

      <View style={styles.group}>
        <AppText variant="caption" weight="bold" color={colors.textMuted} style={styles.groupLabel}>
          LEGAL
        </AppText>
        <View style={styles.card}>
          <Pressable
            onPress={() => router.push('/privacy')}
            style={styles.row}
            accessibilityRole="button"
            accessibilityLabel="Privacy Policy"
          >
            <View style={styles.rowLeft}>
              <View style={styles.iconBox}>
                <AppIcon name="shield" size={18} color={colors.primary} />
              </View>
              <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                Privacy Policy
              </AppText>
            </View>
            <AppIcon name="chevron-right" size={16} color={colors.textMuted} />
          </Pressable>
          <View style={styles.divider} />
          <Pressable
            onPress={() => router.push('/terms')}
            style={styles.row}
            accessibilityRole="button"
            accessibilityLabel="Terms & Conditions"
          >
            <View style={styles.rowLeft}>
              <View style={styles.iconBox}>
                <AppIcon name="file-text" size={18} color={colors.primary} />
              </View>
              <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                Terms & Conditions
              </AppText>
            </View>
            <AppIcon name="chevron-right" size={16} color={colors.textMuted} />
          </Pressable>
        </View>
      </View>

      {isLoggedIn && (
        <View style={[styles.group, styles.dangerGroup]}>
          <AppText variant="caption" weight="bold" color={colors.textMuted} style={styles.groupLabel}>
            DATA & PRIVACY
          </AppText>
          <View style={styles.card}>
            <Pressable
              onPress={() => router.push('/delete-account')}
              style={styles.row}
              accessibilityRole="button"
              accessibilityLabel="Delete Account"
            >
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, styles.dangerIconBox]}>
                  <AppIcon name="trash-2" size={18} color={colors.error} />
                </View>
                <View>
                  <AppText variant="body" weight="semibold" color={colors.error}>
                    Delete Account
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
                    Permanently anonymise your account data
                  </AppText>
                </View>
              </View>
              <AppIcon name="chevron-right" size={16} color={colors.error} />
            </Pressable>
          </View>
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.screenPadding,
    paddingVertical: spacing.md,
    paddingBottom: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screenPadding,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...fontMetrics('title2'),
  },
  headerSpacer: {
    width: 36,
  },
  group: {
    marginBottom: spacing.lg,
  },
  dangerGroup: {
    marginTop: spacing.md,
  },
  groupLabel: {
    marginBottom: spacing.xs + 2,
    marginLeft: 4,
    letterSpacing: 0.6,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
    ...shadows.subtle,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm + 2,
  },
  dangerIconBox: {
    backgroundColor: colors.errorLight,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginHorizontal: spacing.md,
  },
});
