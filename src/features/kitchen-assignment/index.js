/**
 * Feature: Kitchen Assignment
 * Handles automatic assignment of Macra Kitchens based on delivery coordinates.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { AppText } from '../../components';

export { default as kitchenRepository } from '../../repositories/kitchenRepository';

/**
 * Reusable badge showing the automatically assigned kitchen and delivery estimate
 */
export function KitchenAssignmentBadge({ kitchen, style }) {
  if (!kitchen) return null;

  return (
    <View style={[styles.badgeContainer, style]}>
      <View style={styles.dot} />
      <View style={styles.textColumn}>
        <AppText variant="tiny" weight="bold" color={colors.forestGreen}>
          AUTO-ASSIGNED KITCHEN (MOCK PREVIEW)
        </AppText>
        <AppText variant="caption" weight="medium" color={colors.textSecondary} numberOfLines={1}>
          {kitchen.name} • {kitchen.estimatedDeliveryMinutes} mins
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sageGreenLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.forestGreen,
    marginRight: spacing.sm,
  },
  textColumn: {
    flex: 1,
  },
});

