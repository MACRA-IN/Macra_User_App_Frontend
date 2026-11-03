/**
 * Settings Screen
 * Figma reference: 96:2909
 * Account preferences, notification settings, legal links, and session termination.
 */

import React, { useState } from 'react';
import { View, StyleSheet, Pressable, Modal, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import { ScreenContainer, AppText, PrimaryButton, SecondaryButton, AppIcon } from '../components';
import useCustomerStore from '../store/useCustomerStore';

export default function SettingsScreen() {
  const router = useRouter();
  const { customer, logout } = useCustomerStore();

  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleConfirmLogout = () => {
    setShowLogoutModal(false);
    logout();
    router.replace('/welcome');
  };

  return (
    <ScreenContainer scrollable safeArea contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <AppIcon name="arrow-left" size={20} color={colors.textPrimary} />
        </Pressable>
        <AppText variant="h3" weight="bold" color={colors.textPrimary}>
          Settings
        </AppText>
        <View style={{ width: 50 }} />
      </View>

      {/* Account Section */}
      <View style={styles.group}>
        <AppText variant="caption" weight="bold" color={colors.textMuted} style={styles.groupLabel}>
          ACCOUNT & SECURITY
        </AppText>
        <View style={styles.card}>
          <Pressable onPress={() => router.push('/profile-edit')} style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={styles.iconWrap}>
                <AppIcon name="user" size={18} color={colors.navy} />
              </View>
              <View>
                <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                  Profile Information
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  {customer?.name || 'Guest'} • {customer?.phone || '+91 98765 43210'}
                </AppText>
              </View>
            </View>
            <AppIcon name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>

          <View style={styles.divider} />

          <Pressable onPress={() => router.push('/addresses')} style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={styles.iconWrap}>
                <AppIcon name="map-pin" size={18} color={colors.navy} />
              </View>
              <View>
                <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                  Saved Addresses
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Manage delivery locations & instructions
                </AppText>
              </View>
            </View>
            <AppIcon name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>
        </View>
      </View>

      {/* App Preferences */}
      <View style={styles.group}>
        <AppText variant="caption" weight="bold" color={colors.textMuted} style={styles.groupLabel}>
          PREFERENCES
        </AppText>
        <View style={styles.card}>
          <Pressable onPress={() => router.push('/notification-preferences')} style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={styles.iconWrap}>
                <AppIcon name="bell" size={18} color={colors.navy} />
              </View>
              <View>
                <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                  Notification Preferences
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Meal tracking, order SMS, and promo alerts
                </AppText>
              </View>
            </View>
            <AppIcon name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>

          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={styles.iconWrap}>
                <AppIcon name="globe" size={18} color={colors.navy} />
              </View>
              <View>
                <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                  App Language
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  English (India)
                </AppText>
              </View>
            </View>
            <AppText variant="caption" weight="bold" color={colors.forestGreen}>
              DEFAULT
            </AppText>
          </View>
        </View>
      </View>

      {/* Support & Legal */}
      <View style={styles.group}>
        <AppText variant="caption" weight="bold" color={colors.textMuted} style={styles.groupLabel}>
          SUPPORT & LEGAL
        </AppText>
        <View style={styles.card}>
          <Pressable onPress={() => router.push('/support')} style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={styles.iconWrap}>
                <AppIcon name="help-circle" size={18} color={colors.navy} />
              </View>
              <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                Help & Support Center
              </AppText>
            </View>
            <AppIcon name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>

          <View style={styles.divider} />

          <Pressable onPress={() => router.push('/privacy')} style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={styles.iconWrap}>
                <AppIcon name="shield" size={18} color={colors.navy} />
              </View>
              <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                Privacy Policy
              </AppText>
            </View>
            <AppIcon name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>

          <View style={styles.divider} />

          <Pressable onPress={() => router.push('/terms')} style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={styles.iconWrap}>
                <AppIcon name="file-text" size={18} color={colors.navy} />
              </View>
              <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                Terms of Service
              </AppText>
            </View>
            <AppIcon name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>
        </View>
      </View>

      {/* Account Actions */}
      <View style={styles.group}>
        <AppText variant="caption" weight="bold" color={colors.textMuted} style={styles.groupLabel}>
          ACCOUNT ACTIONS
        </AppText>
        <View style={styles.card}>
          <Pressable onPress={() => setShowLogoutModal(true)} style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={styles.iconWrap}>
                <AppIcon name="log-out" size={18} color={colors.navy} />
              </View>
              <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                Log Out
              </AppText>
            </View>
            <AppIcon name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>
        </View>
      </View>

      {/* App Version Info */}
      <AppText variant="caption" color={colors.textMuted} align="center" style={styles.versionFooter}>
        Macra Food Mobile • v1.0.0 (Build 58){'\n'}
        Designed for Clean Nutrition in Hyderabad
      </AppText>

      {/* Logout Modal */}
      <Modal
        visible={showLogoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.modalTitle}>
              Confirm Log Out
            </AppText>
            <AppText variant="body" color={colors.textSecondary} align="center" style={styles.modalDesc}>
              Are you sure you want to sign out of your Macra account?
            </AppText>
            <View style={styles.modalActions}>
              <SecondaryButton
                title="Cancel"
                onPress={() => setShowLogoutModal(false)}
                variant="outline"
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title="Log Out"
                onPress={handleConfirmLogout}
                style={{ flex: 1, backgroundColor: colors.coral }}
              />
            </View>
          </View>
        </View>
      </Modal>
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
    marginBottom: spacing.lg,
  },
  backBtn: {
    paddingVertical: spacing.xs,
  },
  group: {
    marginBottom: spacing.lg,
  },
  groupLabel: {
    marginBottom: spacing.xs,
    marginLeft: spacing.xs,
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginLeft: 48,
  },
  versionFooter: {
    marginTop: spacing.md,
    marginBottom: spacing.xxl,
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  modalTitle: {
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  modalDesc: {
    lineHeight: 20,
    marginBottom: spacing.xl,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
  },
});

