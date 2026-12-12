/**
 * Profile Screen (Phase 8 Upgrade)
 * Figma reference: 96:2546
 * Customer identity, automatic kitchen mapping, account shortcuts, and session management.
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable, Modal, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import { ScreenContainer, AppText, AppIcon, PrimaryButton, SecondaryButton, AuthSheet } from '../components';
import authRepository from '../repositories/authRepository';
import useCustomerStore from '../store/useCustomerStore';
import useNotificationStore from '../store/useNotificationStore';
import useLocationStore from '../store/useLocationStore';
import { kitchenRepository } from '../repositories/kitchenRepository';
import profileRepository from '../repositories/profileRepository';
import orderRepository from '../repositories/orderRepository';

export default function ProfileScreen() {
  const router = useRouter();
  const { customer, setCustomer, assignedKitchen, selectedLocation, logout, isAuthenticated, authToken } =
    useCustomerStore();
  const { unreadCount, fetchNotifications } = useNotificationStore();

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showAuthSheet, setShowAuthSheet] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);

  const isLoggedIn = isAuthenticated && !!authToken && !!customer && !customer.isGuest;
  // Same source as Home: the saved delivery location. The kitchen is looked up if this screen opens first.
  const deliveryLocation = useLocationStore((state) => state.deliveryLocation);
  const deliveryLabel = deliveryLocation
    ? [deliveryLocation.label, deliveryLocation.area].filter(Boolean).join(' • ')
    : selectedLocation?.label || null;

  useEffect(() => {
    if (assignedKitchen || !deliveryLocation?.latitude || !deliveryLocation?.longitude) return;
    let alive = true;
    kitchenRepository
      .assignKitchen(deliveryLocation)
      .then((res) => {
        if (alive && res?.assignedKitchen) useCustomerStore.getState().setAssignedKitchen(res.assignedKitchen);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [assignedKitchen, deliveryLocation?.latitude, deliveryLocation?.longitude]);

  useEffect(() => {
    if (!isLoggedIn) {
      setActiveOrder(null);
      return;
    }
    // Sync notifications count and check for active order when signed in
    Promise.resolve(fetchNotifications()).catch(() => {});
    orderRepository
      .getOrderHistory()
      .then((res) => {
        if (res?.success && res.orders) {
          const found = res.orders.find(
            (o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED'
          );
          setActiveOrder(found || null);
        }
      })
      .catch(() => setActiveOrder(null));
  }, [isLoggedIn]);

  const handleConfirmLogout = async () => {
    setShowLogoutModal(false);
    // Revoke the refresh token and unlink push on the server, then clear the local session.
    await authRepository.logout().catch(() => {});
    logout();
  };

  const initialLetter = customer?.name ? customer.name[0].toUpperCase() : 'A';

  const formatMaskedPhone = (phone) => {
    if (!phone) return '';
    const clean = String(phone).replace(/\s+/g, '');
    const digits = clean.replace(/\D/g, '');
    if (digits.length >= 10) {
      const last10 = digits.slice(-10);
      return `+91 ${last10.slice(0, 2)}****${last10.slice(-4)}`;
    }
    return phone;
  };

  return (
    <ScreenContainer scrollable safeArea showBottomNav={false} contentContainerStyle={styles.container}>
      {/* Header Bar */}
      <View style={styles.topHeader}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <AppIcon name="arrow-left" size={20} color={colors.primary} />
        </Pressable>
        <AppText variant="h3" weight="bold" color={colors.primary}>
          My Account
        </AppText>
        <View style={styles.headerSpacer} />
      </View>

      {/* Profile Header Section: Authenticated Member Card vs. Swiggy/Zomato Guest Card */}
      {isLoggedIn ? (
        <View style={styles.profileCard}>
          <View style={styles.avatarRow}>
            <View style={styles.avatar}>
              <AppText variant="h1" color={colors.surface} weight="bold">
                {initialLetter}
              </AppText>
            </View>

            <View style={styles.profileMeta}>
              <AppText variant="h2" weight="bold" color={colors.textPrimary} numberOfLines={1}>
                {customer.name || 'Macra Customer'}
              </AppText>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <View style={{ width: 18, alignItems: 'center', marginRight: 6 }}>
                  <AppIcon name="phone" size={13} color={colors.textSecondary} />
                </View>
                <AppText variant="bodySmall" color={colors.textSecondary}>
                  {formatMaskedPhone(customer.phone)}
                </AppText>
              </View>
              {customer.email ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                  <View style={{ width: 18, alignItems: 'center', marginRight: 6 }}>
                    <AppIcon name="mail" size={13} color={colors.textMuted} />
                  </View>
                  <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                    {customer.email}
                  </AppText>
                </View>
              ) : null}
            </View>
          </View>

          {/* Dietary Goal Tag & Edit Action */}
          <View style={styles.profileFooter}>
            <View style={styles.goalPill}>
              <AppText variant="caption" weight="bold" color={colors.primary}>
                GOAL: {customer.dietaryPreference || 'High Protein Nutrition'}
              </AppText>
            </View>

            <Pressable
              onPress={() => router.push('/profile-edit')}
              style={styles.editProfileBtn}
              accessibilityRole="button"
              accessibilityLabel="Edit Profile"
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <AppIcon name="edit" size={13} color={colors.accent} />
                <AppText variant="caption" weight="bold" color={colors.accent}>
                  Edit Profile
                </AppText>
              </View>
            </Pressable>
          </View>
        </View>
      ) : (
        /* Swiggy/Zomato Style Clean Guest Card */
        <View style={styles.guestProfileCard}>
          <View style={styles.guestCardHeader}>
            <View style={styles.guestAvatarCircle}>
              <AppIcon name="user" size={24} color={colors.forestGreen} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
                Your Profile
              </AppText>
              <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
                Log in or sign up to view orders and manage profile
              </AppText>
            </View>
          </View>

          <Pressable
            onPress={() => setShowAuthSheet(true)}
            style={({ pressed }) => [
              styles.guestLoginCtaBtn,
              pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Log In or Sign Up"
          >
            <AppText variant="bodySmall" weight="heavy" color="#FFFFFF">
              Log In / Sign Up
            </AppText>
            <AppIcon name="arrow-right" size={15} color="#FFFFFF" style={{ marginLeft: 6 }} />
          </Pressable>

          <View style={styles.guestTrustPill}>
            <View style={styles.guestPulseDot} />
            <AppText variant="tiny" weight="bold" color={colors.textMuted}>
              Browsing as Guest • Pure Veg & Macro Filters Active
            </AppText>
          </View>
        </View>
      )}

      {/* Automatic Kitchen Assignment Banner */}
      <View style={styles.kitchenBanner}>
        <View style={styles.kitchenHeaderRow}>
          <View style={styles.greenPulseDot} />
          <AppText variant="caption" weight="bold" color={colors.forestGreen} style={styles.kitchenTag}>
            AUTOMATIC KITCHEN ASSIGNMENT
          </AppText>
        </View>
        <AppText variant="body" weight="bold" color={colors.textPrimary}>
          {assignedKitchen?.name || (deliveryLabel ? 'Finding your kitchen…' : 'Choose a delivery address')}
        </AppText>
        <AppText variant="caption" color={colors.textSecondary} style={styles.kitchenAddress}>
          {deliveryLabel ? `Delivering to: ${deliveryLabel}` : 'Set your delivery address to see your kitchen.'}
        </AppText>
      </View>

      {/* Group 1: Core Navigation (Shown only for authenticated members) */}
      {isLoggedIn && (
        <View style={styles.menuGroup}>
          <AppText variant="caption" weight="bold" color={colors.textMuted} style={styles.groupLabel}>
            ACCOUNT SHORTCUTS
          </AppText>

          {/* Live Active Order Tracking Banner */}
          {activeOrder && (
            <Pressable
              onPress={() => router.push({ pathname: '/order-tracking', params: { orderId: activeOrder.id } })}
              style={styles.activeOrderBanner}
              accessibilityRole="button"
              accessibilityLabel="Track active delivery"
            >
              <View style={styles.activeOrderLeft}>
                <View style={styles.livePulseDot} />
                <View style={{ flex: 1 }}>
                  <View style={styles.liveTagRow}>
                    <AppText variant="tiny" weight="heavy" color={colors.primary}>
                      ORDER IN PROGRESS • #{activeOrder.displayCode || activeOrder.orderCode || activeOrder.id}
                    </AppText>
                  </View>
                  <AppText variant="bodySmall" weight="bold" color={colors.textPrimary} style={{ marginTop: 2 }}>
                    {activeOrder.status === 'OUT_FOR_DELIVERY'
                      ? 'Rider picked up & en route'
                      : activeOrder.status === 'READY_FOR_PICKUP'
                      ? 'Packed & waiting for rider'
                      : activeOrder.status === 'PREPARING'
                      ? 'Kitchen is preparing your meal'
                      : activeOrder.status === 'ACCEPTED'
                      ? 'Kitchen accepted your order'
                      : 'Order confirmed'}
                    {activeOrder.estimatedDeliveryMinutes != null ? ` (~${activeOrder.estimatedDeliveryMinutes} mins)` : ''}
                  </AppText>
                </View>
              </View>
              <View style={styles.trackLivePill}>
                <AppText variant="tiny" weight="bold" color="#FFFFFF">
                  Track Live
                </AppText>
              </View>
            </Pressable>
          )}

          <View style={styles.menuCard}>
            <Pressable
              onPress={() => router.push(activeOrder ? { pathname: '/order-tracking', params: { orderId: activeOrder.id } } : '/orders')}
              style={styles.menuRow}
              accessibilityRole="button"
              accessibilityLabel="My Orders"
            >
              <View style={styles.rowLeft}>
                <View style={styles.menuIconBox}>
                  <AppIcon name="package" size={18} color={colors.accent} />
                </View>
                <View style={styles.menuTextContainer}>
                  <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                    My Orders
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
                    {activeOrder
                      ? '1 order currently on the way • Tap to track'
                      : 'Track live delivery & past orders'}
                  </AppText>
                </View>
              </View>
              {activeOrder ? (
                <View style={styles.trackingBadgePill}>
                  <AppText variant="tiny" weight="bold" color={colors.primary}>
                    Live
                  </AppText>
                </View>
              ) : (
                <AppIcon name="chevron-right" size={16} color={colors.textMuted} />
              )}
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              onPress={() => router.push('/favourites')}
              style={styles.menuRow}
              accessibilityRole="button"
              accessibilityLabel="Saved Favourites"
            >
              <View style={styles.rowLeft}>
                <View style={styles.menuIconBox}>
                  <AppIcon name="heart" size={18} color={colors.coral} />
                </View>
                <View style={styles.menuTextContainer}>
                  <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                    Saved Favourites
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
                    Quick re-order your favorite dishes
                  </AppText>
                </View>
              </View>
              <AppIcon name="chevron-right" size={16} color={colors.textMuted} />
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              onPress={() => router.push('/notifications')}
              style={styles.menuRow}
              accessibilityRole="button"
              accessibilityLabel="Notifications Centre"
            >
              <View style={styles.rowLeft}>
                <View style={styles.menuIconBox}>
                  <AppIcon name="bell" size={18} color={colors.primary} />
                </View>
                <View style={styles.menuTextContainer}>
                  <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                    Notifications Centre
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
                    Order alerts, offers & status updates
                  </AppText>
                </View>
              </View>
              <View style={styles.rowRight}>
                {unreadCount > 0 && (
                  <View style={styles.unreadBadge}>
                    <AppText variant="caption" weight="bold" color="#FFFFFF">
                      {unreadCount}
                    </AppText>
                  </View>
                )}
                <AppIcon name="chevron-right" size={16} color={colors.textMuted} />
              </View>
            </Pressable>
          </View>
        </View>
      )}

      {/* Group 2: Preferences & Support */}
      <View style={styles.menuGroup}>
        <AppText variant="caption" weight="bold" color={colors.textMuted} style={styles.groupLabel}>
          PREFERENCES & SUPPORT
        </AppText>

        <View style={styles.menuCard}>
          <Pressable
            onPress={() => router.push('/notification-preferences')}
            style={styles.menuRow}
            accessibilityRole="button"
            accessibilityLabel="Notification Preferences"
          >
            <View style={styles.rowLeft}>
              <View style={styles.menuIconBox}>
                <AppIcon name="sliders" size={18} color={colors.primary} />
              </View>
              <View style={styles.menuTextContainer}>
                <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                  Notification Preferences
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
                  Meal tracking, order SMS, and promo alerts
                </AppText>
              </View>
            </View>
            <AppIcon name="chevron-right" size={16} color={colors.textMuted} />
          </Pressable>

          <View style={styles.divider} />

          <View style={styles.menuRow} accessibilityLabel="App Language: English (India)">
            <View style={styles.rowLeft}>
              <View style={styles.menuIconBox}>
                <AppIcon name="globe" size={18} color={colors.primary} />
              </View>
              <View style={styles.menuTextContainer}>
                <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                  App Language
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
                  English (India)
                </AppText>
              </View>
            </View>
            <View style={styles.langBadgePill}>
              <AppText variant="tiny" weight="bold" color={colors.forestGreen}>
                DEFAULT
              </AppText>
            </View>
          </View>

          <View style={styles.divider} />

          <Pressable
            onPress={() => router.push('/support')}
            style={styles.menuRow}
            accessibilityRole="button"
            accessibilityLabel="Help & Support Center"
          >
            <View style={styles.rowLeft}>
              <View style={styles.menuIconBox}>
                <AppIcon name="help-circle" size={18} color={colors.accent} />
              </View>
              <View style={styles.menuTextContainer}>
                <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                  Help & Support Center
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
                  FAQs & customer care tickets
                </AppText>
              </View>
            </View>
            <AppIcon name="chevron-right" size={16} color={colors.textMuted} />
          </Pressable>
        </View>
      </View>

      {/* Group 3: Legal & Policy */}
      <View style={styles.menuGroup}>
        <AppText variant="caption" weight="bold" color={colors.textMuted} style={styles.groupLabel}>
          LEGAL & INFO
        </AppText>

        <View style={styles.menuCard}>
          <Pressable
            onPress={() => router.push('/privacy')}
            style={styles.menuRow}
            accessibilityRole="button"
            accessibilityLabel="Privacy Policy"
          >
            <View style={styles.rowLeft}>
              <View style={styles.menuIconBox}>
                <AppIcon name="shield" size={18} color={colors.primary} />
              </View>
              <View style={styles.menuTextContainer}>
                <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                  Privacy Policy
                </AppText>
              </View>
            </View>
            <AppIcon name="chevron-right" size={16} color={colors.textMuted} />
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            onPress={() => router.push('/terms')}
            style={styles.menuRow}
            accessibilityRole="button"
            accessibilityLabel="Terms & Conditions"
          >
            <View style={styles.rowLeft}>
              <View style={styles.menuIconBox}>
                <AppIcon name="file-text" size={18} color={colors.primary} />
              </View>
              <View style={styles.menuTextContainer}>
                <AppText variant="body" weight="semibold" color={colors.textPrimary}>
                  Terms & Conditions
                </AppText>
              </View>
            </View>
            <AppIcon name="chevron-right" size={16} color={colors.textMuted} />
          </Pressable>
        </View>
      </View>

      {/* Logout Action (Shown only when logged in) */}
      {isLoggedIn && (
        <SecondaryButton
          title="Log Out"
          onPress={() => setShowLogoutModal(true)}
          variant="outline"
          style={styles.logoutBtn}
          accessibilityRole="button"
          accessibilityLabel="Log out of account"
        />
      )}

      <AppText variant="caption" color={colors.textMuted} align="center" style={styles.versionText}>
        Macra Food Customer App • v1.0.0 (Hyderabad)
      </AppText>

      {/* Custom Logout Confirmation Dialog */}
      <Modal
        visible={showLogoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.logoutModalIcon}>
              <AppIcon name="log-out" size={28} color={colors.error} />
            </View>
            <AppText variant="h2" weight="bold" color={colors.textPrimary} style={styles.modalTitle}>
              Log Out of Macra?
            </AppText>
            <AppText variant="body" color={colors.textSecondary} align="center" style={styles.modalDesc}>
              Your saved addresses and order history will remain securely stored with your account.
            </AppText>

            <View style={styles.modalActions}>
              <SecondaryButton
                title="Cancel"
                onPress={() => setShowLogoutModal(false)}
                variant="outline"
                style={styles.modalCancelBtn}
              />
              <PrimaryButton
                title="Log Out"
                onPress={handleConfirmLogout}
                style={styles.modalLogoutBtn}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Unified In-Context Swiggy/Zomato Style Login Modal / Bottom Sheet */}
      <AuthSheet
        visible={showAuthSheet}
        onClose={() => setShowAuthSheet(false)}
        onSuccess={() => setShowAuthSheet(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.screenPadding,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  backBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 48,
    height: 48,
  },
  authPromptContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.screenPadding,
  },
  authPromptCard: {
    backgroundColor: colors.surface,
    padding: spacing.xl,
    borderRadius: radius.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.forestGreenSurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  authTitle: {
    marginBottom: spacing.xs,
  },
  authSub: {
    marginBottom: spacing.xl,
    lineHeight: 22,
  },
  authBtn: {
    width: '100%',
    marginBottom: spacing.md,
  },
  profileCard: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.md,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.forestGreen,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  profileMeta: {
    flex: 1,
  },
  phoneText: {
    marginTop: 2,
    marginBottom: 2,
  },
  profileFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  goalPill: {
    backgroundColor: colors.forestGreenSurface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  editProfileBtn: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
  },
  kitchenBanner: {
    backgroundColor: colors.forestGreenSurface,
    padding: spacing.md,
    borderRadius: radius.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.sageGreenLight,
  },
  kitchenHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xxs,
  },
  greenPulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.brandGreen,
    marginRight: spacing.xs,
  },
  kitchenTag: {
    letterSpacing: 0.5,
  },
  kitchenAddress: {
    marginTop: 2,
  },
  activeOrderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF0F6',
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.subtle,
  },
  activeOrderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  livePulseDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
    marginRight: spacing.sm,
  },
  liveTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trackLivePill: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  trackingBadgePill: {
    backgroundColor: 'rgba(255, 43, 133, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  menuGroup: {
    marginBottom: spacing.lg,
  },
  groupLabel: {
    marginBottom: spacing.xs,
    marginLeft: spacing.xs,
    letterSpacing: 0.5,
  },
  menuCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
  },
  langBadgePill: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: spacing.sm,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  menuTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  unreadBadge: {
    backgroundColor: colors.coral,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginLeft: 68,
  },
  logoutBtn: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  versionText: {
    marginBottom: spacing.xl,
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
    maxWidth: 340,
    alignItems: 'center',
  },
  logoutModalIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.forestGreenSurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    marginBottom: spacing.xs,
  },
  modalDesc: {
    marginBottom: spacing.xl,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
  },
  modalCancelBtn: {
    flex: 1,
  },
  modalLogoutBtn: {
    flex: 1,
    backgroundColor: colors.coral,
  },
  guestProfileCard: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    marginBottom: spacing.md,
    ...shadows.card,
  },
  guestCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  guestAvatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestLoginCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    minHeight: 48,
    paddingVertical: 14,
    borderRadius: radius.lg,
    marginBottom: spacing.sm,
  },
  guestTrustPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    paddingVertical: 6,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    gap: 6,
  },
  guestPulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.forestGreen,
  },
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  authSheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.lg,
    paddingBottom: Platform.OS === 'ios' ? 40 : spacing.xl,
    paddingTop: spacing.sm,
    maxWidth: 540,
    width: '100%',
    alignSelf: 'center',
    ...shadows.elevated,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#CBD5E1',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  sheetCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBody: {
    width: '100%',
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    paddingHorizontal: spacing.md,
    height: 52,
    marginBottom: spacing.md,
  },
  countryCodeBadge: {
    marginRight: spacing.sm,
    paddingRight: spacing.sm,
    borderRightWidth: 1,
    borderRightColor: '#CBD5E1',
  },
  phoneTextInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    outlineStyle: 'none',
  },
  sheetContinueBtn: {
    backgroundColor: colors.primary,
    height: 50,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  otpRow: {
    marginBottom: spacing.lg,
    alignItems: 'center',
  },
  otpInputBox: {
    width: 200,
    height: 52,
    borderWidth: 2,
    borderColor: colors.forestGreen,
    borderRadius: radius.lg,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 8,
    color: colors.forestGreen,
    backgroundColor: '#ECFDF5',
    outlineStyle: 'none',
  },
});
