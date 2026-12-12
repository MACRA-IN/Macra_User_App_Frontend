import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { colors, shadows, spacing } from '../../theme';
import AppIcon from '../common/AppIcon';
import AppText from '../common/AppText';

export default function OrderDeliveredView({
  order,
  tracking,
  paymentSummary,
  riderName,
  onOpenSummary,
  onOpenFoodReview,
  onOpenRiderReview,
  onReorder,
  reordering = false,
  onHelp,
  onBackHome,
}) {
  const displayId = order?.displayCode || order?.id || '';
  const totalAmount = order?.totalAmount != null ? Math.round(Number(order.totalAmount)) : 0;
  const deliveredStep = (tracking?.steps || []).find((s) => s.key === 'DELIVERED');
  const rawDeliveredAt =
    deliveredStep?.time || order?.deliveredAt || order?.updatedAt || order?.createdAt;
  const deliveredTimeLabel = rawDeliveredAt
    ? new Date(rawDeliveredAt).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'Completed';

  const foodRating = order?.review?.foodRating || 0;
  const riderRating = order?.review?.riderRating || 0;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero Completion Badge */}
      <View style={styles.heroCard}>
        <View style={styles.checkBadge}>
          <AppIcon name="check" size={30} color="#FFFFFF" strokeWidth={3} />
        </View>
        <AppText variant="h1" weight="heavy" color="#111827" align="center" style={{ marginTop: 12 }}>
          Delivered Fresh
        </AppText>
        <AppText variant="bodySmall" color="#475569" align="center" style={{ marginTop: 4 }}>
          Enjoy your high-protein Macra meal
        </AppText>

        <View style={styles.metaGrid}>
          <View style={styles.metaCell}>
            <AppText variant="tiny" color="#64748B">ORDER ID</AppText>
            <AppText variant="bodySmall" weight="heavy" color="#111827">#{displayId}</AppText>
          </View>
          <View style={styles.metaCell}>
            <AppText variant="tiny" color="#64748B">DELIVERED AT</AppText>
            <AppText variant="bodySmall" weight="bold" color="#111827">{deliveredTimeLabel}</AppText>
          </View>
          <View style={styles.metaCell}>
            <AppText variant="tiny" color="#64748B">TOTAL</AppText>
            <AppText variant="bodySmall" weight="heavy" color={colors.primary}>₹{totalAmount}</AppText>
          </View>
          <View style={styles.metaCell}>
            <AppText variant="tiny" color="#64748B">PAYMENT</AppText>
            <AppText variant="bodySmall" weight="bold" color="#059669">{paymentSummary}</AppText>
          </View>
        </View>
      </View>

      {/* Independent Review Shortcuts */}
      <View style={styles.reviewRow}>
        <Pressable
          onPress={onOpenFoodReview}
          style={({ pressed }) => [styles.reviewShortcutCard, pressed && { opacity: 0.9 }]}
        >
          <View style={styles.reviewIconCircle}>
            <AppIcon
              name="star"
              size={18}
              color={foodRating > 0 ? '#F59E0B' : colors.primary}
              fill={foodRating > 0 ? '#FFB800' : 'transparent'}
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="bodySmall" weight="heavy" color="#111827">
              {foodRating > 0 ? 'Reviewed Food' : 'Rate Your Food'}
            </AppText>
            <AppText variant="tiny" color={foodRating > 0 ? '#059669' : '#64748B'}>
              {foodRating > 0 ? `${foodRating} / 5 stars · Tap to edit` : 'Tap to rate meals & macros'}
            </AppText>
          </View>
          <AppIcon name="chevron-right" size={16} color="#94A3B8" />
        </Pressable>

        <Pressable
          onPress={onOpenRiderReview}
          style={({ pressed }) => [styles.reviewShortcutCard, pressed && { opacity: 0.9 }]}
        >
          <View style={[styles.reviewIconCircle, { backgroundColor: '#ECFDF5' }]}>
            <AppIcon
              name="captain"
              size={20}
              color={riderRating > 0 ? '#059669' : '#0F766E'}
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="bodySmall" weight="heavy" color="#111827">
              {riderRating > 0 ? 'Reviewed Rider' : 'Rate Your Rider'}
            </AppText>
            <AppText variant="tiny" color={riderRating > 0 ? '#059669' : '#64748B'}>
              {riderRating > 0
                ? `${riderRating} / 5 stars · ${riderName || 'Rider'}`
                : `Share feedback for ${riderName || 'partner'}`}
            </AppText>
          </View>
          <AppIcon name="chevron-right" size={16} color="#94A3B8" />
        </Pressable>
      </View>

      {/* Primary Actions */}
      <View style={styles.actionsCard}>
        <Pressable
          onPress={onOpenSummary}
          style={({ pressed }) => [styles.actionRow, pressed && { backgroundColor: '#F8FAFC' }]}
        >
          <AppIcon name="receipt" size={18} color={colors.primary} />
          <AppText variant="bodySmall" weight="bold" color="#111827" style={styles.actionText}>
            View Order Details & Bill
          </AppText>
          <AppIcon name="chevron-right" size={16} color="#94A3B8" />
        </Pressable>

        <View style={styles.rowDivider} />

        <Pressable
          onPress={onReorder}
          disabled={reordering}
          style={({ pressed }) => [styles.actionRow, pressed && { backgroundColor: '#F8FAFC' }]}
        >
          <AppIcon name="refresh-cw" size={18} color="#0F766E" />
          <AppText variant="bodySmall" weight="bold" color="#111827" style={styles.actionText}>
            {reordering ? 'Checking item availability...' : 'Reorder These Meals'}
          </AppText>
          <AppIcon name="chevron-right" size={16} color="#94A3B8" />
        </Pressable>

        <View style={styles.rowDivider} />

        <Pressable
          onPress={onHelp}
          style={({ pressed }) => [styles.actionRow, pressed && { backgroundColor: '#F8FAFC' }]}
        >
          <AppIcon name="help-circle" size={18} color="#475569" />
          <AppText variant="bodySmall" weight="bold" color="#111827" style={styles.actionText}>
            Get Help With This Order
          </AppText>
          <AppIcon name="chevron-right" size={16} color="#94A3B8" />
        </Pressable>
      </View>

      <Pressable
        onPress={onBackHome}
        style={({ pressed }) => [styles.homeBtn, pressed && { opacity: 0.9 }]}
      >
        <AppText variant="body" weight="heavy" color="#FFFFFF">
          Back to Home
        </AppText>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    padding: spacing.md,
    paddingBottom: 36,
    gap: 14,
  },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FCE7F3',
    padding: 20,
    alignItems: 'center',
    ...shadows.card,
  },
  checkBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    rowGap: 12,
  },
  metaCell: {
    width: '50%',
    gap: 2,
  },
  reviewRow: {
    gap: 10,
  },
  reviewShortcutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    padding: 14,
    ...shadows.subtle,
  },
  reviewIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF1F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  actionText: {
    flex: 1,
    marginLeft: 12,
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  homeBtn: {
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
});
