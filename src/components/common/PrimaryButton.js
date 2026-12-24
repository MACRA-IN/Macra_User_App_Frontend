/**
 * PrimaryButton - Main high-intent CTA button
 * Source: Macra Food / Style guide
 * Measured recipe:
 * height: 52px; padding: 0 20px; border-radius: 14px; background: #163E32;
 * Typography: Inter - 14 / 600 / Auto, color: #FFFFFF
 */

import React from 'react';
import { Pressable, StyleSheet, ActivityIndicator, View } from 'react-native';
import { colors, radius, spacing, shadows } from '../../theme';
import AppText from './AppText';
import AppIcon from './AppIcon';
import { fontMetrics } from '../../theme/typography';

export default function PrimaryButton({
  title,
  onPress,
  disabled = false,
  loading = false,
  icon = null,
  iconPosition = 'right',
  style,
  textStyle,
  fullWidth = true,
  size = 'medium', // 'small' | 'medium' | 'large'
  ...rest
}) {
  const isInteractive = !disabled && !loading;

  const height = size === 'small' ? 44 : size === 'large' ? 56 : 52;
  const textSize = size === 'small' ? 'caption' : size === 'large' ? 'bodyLarge' : 'body';

  return (
    <Pressable
      onPress={isInteractive ? onPress : undefined}
      style={({ pressed }) => [
        styles.base,
        {
          height,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          opacity: disabled ? 0.45 : pressed ? 0.92 : 1,
          transform: [{ scale: pressed && isInteractive ? 0.99 : 1 }],
        },
        style,
      ]}
      android_ripple={
        isInteractive ? { color: 'rgba(255, 255, 255, 0.15)', borderless: false } : undefined
      }
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color="#FFFFFF" />
      ) : (
        <View style={styles.content}>
          {icon && iconPosition === 'left' && (
            <View style={styles.iconContainer}>
              {typeof icon === 'string' ? <AppIcon name={icon} size={16} color="#FFFFFF" /> : icon}
            </View>
          )}
          <AppText
            variant={textSize}
            weight="semibold"
            color="#FFFFFF"
            style={[styles.text, textStyle]}
          >
            {title}
          </AppText>
          {icon && iconPosition === 'right' && (
            <View style={[styles.iconContainer, { marginLeft: spacing.xs, marginRight: 0 }]}>
              {typeof icon === 'string' ? <AppIcon name={icon} size={16} color="#FFFFFF" /> : icon}
            </View>
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.forest,
    borderRadius: radius.button, // Measured 14px
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,       // Measured 0 20px
    overflow: 'hidden',
    ...shadows.subtle,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginRight: spacing.sm,
  },
  text: {
    ...fontMetrics('callout'),
    includeFontPadding: false,
  },
});
