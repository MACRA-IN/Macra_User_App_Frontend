/**
 * EmptyState - Empty or Not Found placeholder view
 * Contemporary presentation with AppIcon vector glyphs, calm typography, and primary action.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import colors from '../../theme/colors';
import radius from '../../theme/radius';
import spacing from '../../theme/spacing';
import AppText from './AppText';
import AppIcon from './AppIcon';
import PrimaryButton from './PrimaryButton';

export default function EmptyState({
  iconName = 'utensils',
  icon = null,
  title = 'No Items Found',
  message,
  description,
  actionTitle,
  actionLabel,
  onActionPress,
  onAction,
  style,
}) {
  const resolvedMessage = message || description || 'There is nothing here at the moment.';
  const resolvedActionTitle = actionTitle || actionLabel;
  const resolvedOnAction = onActionPress || onAction;

  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconCircle}>
        {icon ? (
          icon
        ) : (
          <AppIcon name={iconName} size={32} color={colors.accent} />
        )}
      </View>

      <AppText variant="h3" weight="bold" color={colors.textPrimary} style={styles.title}>
        {title}
      </AppText>

      <AppText
        variant="body"
        color={colors.textSecondary}
        align="center"
        style={styles.message}
      >
        {resolvedMessage}
      </AppText>

      {resolvedActionTitle && resolvedOnAction && (
        <PrimaryButton
          title={resolvedActionTitle}
          onPress={resolvedOnAction}
          fullWidth={false}
          style={styles.button}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 43, 133, 0.18)',
  },
  title: {
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  message: {
    maxWidth: 280,
    marginBottom: spacing.xl,
    lineHeight: 20,
  },
  button: {
    minWidth: 160,
    alignSelf: 'center',
  },
});
