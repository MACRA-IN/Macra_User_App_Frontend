/**
 * Notifications Centre Screen
 * List notifications, read/unread states, filtering, and order shortcuts.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, Pressable, ScrollView, Modal, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import { ScreenContainer, AppText, AppIcon, EmptyState, PrimaryButton } from '../components';
import useNotificationStore from '../store/useNotificationStore';
import promotionsService from '../services/api/promotionsService';
import { fontMetrics } from '../theme/typography';

const FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'ORDERS', label: 'Orders' },
  { id: 'PROMOS', label: 'Promotions' },
];

export default function NotificationsScreen() {
  const router = useRouter();
  const { notifications, unreadCount, isLoading, fetchNotifications, markAsRead, markAllAsRead } =
    useNotificationStore();

  const [activeFilter, setActiveFilter] = useState('ALL');
  const [selectedNotif, setSelectedNotif] = useState(null);

  useEffect(() => {
    fetchNotifications(activeFilter);
  }, [activeFilter, fetchNotifications]);

  const handleRefresh = useCallback(() => {
    fetchNotifications(activeFilter);
  }, [activeFilter, fetchNotifications]);

  const handleNotificationPress = async (item) => {
    if (!item.isRead) {
      markAsRead(item.id).catch(() => {});
    }
    const campId = item.campaignId || item.data?.campaignId;
    if (campId) {
      promotionsService.recordCampaignEvent(campId, 'OPENED').catch(() => {});
      promotionsService.recordCampaignEvent(campId, 'CLICKED').catch(() => {});
    }
    if (item.orderId) {
      router.push({ pathname: '/order-tracking', params: { orderId: item.orderId } });
      return;
    }
    setSelectedNotif(item);
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'ORDER':
        return 'package';
      case 'PAYMENT':
        return 'credit-card';
      case 'DELIVERY':
        return 'truck';
      case 'PROMO':
        return 'tag';
      default:
        return 'bell';
    }
  };

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl refreshing={isLoading} onRefresh={handleRefresh} tintColor={colors.primary} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerSideLeft}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
            style={styles.backBtn}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
        </View>
        <AppText variant="h3" weight="bold" color={colors.primary} style={styles.headerTitle}>
          Notifications
        </AppText>
        <View style={styles.headerSideRight}>
          {unreadCount > 0 ? (
            <Pressable onPress={markAllAsRead} hitSlop={8} style={styles.markAllBtn}>
              <AppText variant="caption" weight="bold" color={colors.accent} numberOfLines={1}>
                Mark All Read
              </AppText>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        {FILTERS.map((f) => {
          const isSelected = activeFilter === f.id;
          return (
            <Pressable
              key={f.id}
              onPress={() => setActiveFilter(f.id)}
              style={[styles.filterChip, isSelected && styles.filterChipActive]}
            >
              <AppText
                variant="caption"
                weight={isSelected ? 'bold' : 'medium'}
                color={isSelected ? colors.surface : colors.textPrimary}
              >
                {f.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {/* Notification List */}
      {notifications.length === 0 ? (
        <EmptyState
          title="No Notifications"
          message="You're all caught up! New order updates and fresh kitchen releases will appear here."
          iconName="bell"
          actionTitle="Explore Menu"
          onAction={() => router.replace('/home')}
        />
      ) : (
        <View style={styles.list}>
          {notifications.map((item) => {
            const icon = getTypeIcon(item.type);
            const formattedDate = new Date(item.createdAt).toLocaleDateString('en-IN', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <Pressable
                key={item.id}
                onPress={() => handleNotificationPress(item)}
                style={({ pressed }) => [
                  styles.notifCard,
                  !item.isRead && styles.notifCardUnread,
                  pressed && { opacity: 0.78 },
                ]}
              >
                <View style={styles.iconCol}>
                  <View style={[styles.iconBadge, !item.isRead && styles.iconBadgeUnread]}>
                    <AppIcon name={icon} size={16} color={!item.isRead ? colors.accent : colors.textMuted} />
                  </View>
                </View>

                <View style={styles.contentCol}>
                  <View style={styles.titleRow}>
                    <AppText
                      variant="body"
                      weight={item.isRead ? 'medium' : 'bold'}
                      color={colors.textPrimary}
                      style={styles.notifTitle}
                      numberOfLines={1}
                    >
                      {item.title}
                    </AppText>
                    {!item.isRead && <View style={styles.unreadDot} />}
                  </View>

                  <AppText variant="caption" color={colors.textSecondary} style={styles.notifMsg}>
                    {item.message}
                  </AppText>

                  <View style={styles.footerRow}>
                    <AppText variant="caption" color={colors.textMuted} style={styles.timestamp}>
                      {formattedDate}
                    </AppText>
                    {item.orderId ? (
                      <View style={[styles.orderLink, { flexDirection: 'row', alignItems: 'center' }]}>
                        <AppText variant="caption" weight="bold" color={colors.forestGreen}>
                          View Order
                        </AppText>
                        <AppIcon name="arrow-right" size={12} color={colors.forestGreen} style={{ marginLeft: 3 }} />
                      </View>
                    ) : (
                      <View style={[styles.orderLink, { flexDirection: 'row', alignItems: 'center' }]}>
                        <AppText variant="caption" weight="semibold" color={colors.primary}>
                          View
                        </AppText>
                        <AppIcon name="chevron-right" size={12} color={colors.primary} style={{ marginLeft: 2 }} />
                      </View>
                    )}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* Notification Popup Preview Modal */}
      <Modal
        transparent
        animationType="fade"
        visible={Boolean(selectedNotif)}
        onRequestClose={() => setSelectedNotif(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSelectedNotif(null)} />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={[styles.iconBadge, styles.iconBadgeUnread]}>
                <AppIcon name={getTypeIcon(selectedNotif?.type)} size={18} color={colors.accent} />
              </View>
              <Pressable onPress={() => setSelectedNotif(null)} hitSlop={10} style={styles.modalClose}>
                <AppIcon name="x" size={18} color={colors.textMuted} />
              </Pressable>
            </View>
            <AppText variant="h3" weight="heavy" color={colors.textPrimary} style={styles.modalTitle}>
              {selectedNotif?.title}
            </AppText>
            <AppText variant="body" color={colors.textSecondary} style={styles.modalMessage}>
              {selectedNotif?.message}
            </AppText>
            {selectedNotif?.createdAt ? (
              <AppText variant="caption" color={colors.textMuted} style={styles.modalTime}>
                {new Date(selectedNotif.createdAt).toLocaleString('en-IN', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </AppText>
            ) : null}
            <View style={styles.modalActions}>
              {selectedNotif?.deepLink && selectedNotif.deepLink !== '/notifications' ? (
                <PrimaryButton
                  title="View Details"
                  onPress={() => {
                    const campId = selectedNotif?.campaignId || selectedNotif?.data?.campaignId;
                    if (campId) {
                      promotionsService.recordCampaignEvent(campId, 'CLICKED').catch(() => {});
                    }
                    const target = selectedNotif.deepLink;
                    setSelectedNotif(null);
                    router.push(target);
                  }}
                />
              ) : (
                <PrimaryButton title="Got it" onPress={() => setSelectedNotif(null)} />
              )}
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  headerSideLeft: {
    width: 96,
    alignItems: 'flex-start',
  },
  headerTitle: {
    textAlign: 'center',
  },
  headerSideRight: {
    width: 96,
    alignItems: 'flex-end',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.subtle,
  },
  markAllBtn: {
    paddingVertical: 6,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceSecondary,
  },
  modalTitle: {
    marginBottom: spacing.xs,
  },
  modalMessage: {
    marginBottom: spacing.md,
  },
  modalTime: {
    marginBottom: spacing.lg,
  },
  modalActions: {
    marginTop: spacing.xs,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  filterChipActive: {
    backgroundColor: colors.forestGreen,
    borderColor: colors.forestGreen,
  },
  list: {
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  notifCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    flexDirection: 'row',
    gap: spacing.md,
  },
  notifCardUnread: {
    backgroundColor: '#FAFDF9',
    borderColor: colors.sageGreenMedium,
  },
  iconCol: {
    paddingTop: 2,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeUnread: {
    backgroundColor: colors.forestGreenSurface,
  },
  iconEmoji: {
    ...fontMetrics('title1'),
  },
  contentCol: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  notifTitle: {
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.coral,
    marginLeft: spacing.xs,
  },
  notifMsg: {
    marginBottom: spacing.xs,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timestamp: {
    ...fontMetrics('caption'),
  },
  orderLink: {
    paddingVertical: 2,
  },
});

