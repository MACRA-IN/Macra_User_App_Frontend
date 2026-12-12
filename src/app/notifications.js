/**
 * Notifications Centre Screen
 * List notifications, read/unread states, filtering, and order shortcuts.
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import { ScreenContainer, AppText, AppIcon, EmptyState, SecondaryButton } from '../components';
import useNotificationStore from '../store/useNotificationStore';

const FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'ORDERS', label: 'Orders' },
  { id: 'PROMOS', label: 'Promotions' },
];

export default function NotificationsScreen() {
  const router = useRouter();
  const { notifications, unreadCount, fetchNotifications, markAsRead, markAllAsRead } =
    useNotificationStore();

  const [activeFilter, setActiveFilter] = useState('ALL');

  useEffect(() => {
    fetchNotifications(activeFilter);
  }, [activeFilter]);

  const handleNotificationPress = async (item) => {
    if (!item.isRead) {
      await markAsRead(item.id);
    }
    if (item.orderId) {
      router.push('/orders');
    }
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
    <ScreenContainer scrollable safeArea contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <AppIcon name="arrow-left" size={16} color={colors.primary} />
          <AppText variant="bodySmall" weight="bold" color={colors.primary} style={{ marginLeft: 4 }}>
            Back
          </AppText>
        </Pressable>
        <AppText variant="h3" weight="bold" color={colors.primary}>
          Notifications
        </AppText>
        {unreadCount > 0 ? (
          <Pressable onPress={markAllAsRead} hitSlop={8}>
            <AppText variant="caption" weight="bold" color={colors.accent}>
              Mark All Read
            </AppText>
          </Pressable>
        ) : (
          <View style={{ width: 60 }} />
        )}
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
                style={[styles.notifCard, !item.isRead && styles.notifCardUnread]}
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
                    {item.orderId && (
                      <View style={[styles.orderLink, { flexDirection: 'row', alignItems: 'center' }]}>
                        <AppText variant="caption" weight="bold" color={colors.forestGreen}>
                          View Order
                        </AppText>
                        <AppIcon name="arrow-right" size={12} color={colors.forestGreen} style={{ marginLeft: 3 }} />
                      </View>
                    )}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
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
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingVertical: spacing.xs,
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
    fontSize: 20,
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
    lineHeight: 18,
    marginBottom: spacing.xs,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timestamp: {
    fontSize: 11,
  },
  orderLink: {
    paddingVertical: 2,
  },
});

