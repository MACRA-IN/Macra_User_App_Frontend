/**
 * SecondaryButton - Secondary action button
 * Source: Macra Food / Style guide ("Keep browsing")
 * Measured recipe:
 * height: 52px; padding: 0 20px; border-radius: 14px; background: #FFFFFF; border: 1px solid #E3E6DD;
 * Typography: Inter - 14 / 600 / Auto, color: #163E32 (Forest)
 */

import React from 'react';
import { Pressable, StyleSheet, ActivityIndicator, View } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import AppText from './AppText';
import AppIcon from './AppIcon';
import { fontMetrics } from '../../theme/typography';

export default function SecondaryButton({
  title,
  onPress,
  disabled = false,
  loading = false,
  icon = null,
  variant = 'outline', // 'outline' | 'sage' | 'ghost'
  style,
  textStyle,
  fullWidth = true,
  size = 'medium',
  ...rest
}) {
  const isInteractive = !disabled && !loading;
  const height = size === 'small' ? 44 : size === 'large' ? 56 : 52;
  const textSize = size === 'small' ? 'caption' : size === 'large' ? 'bodyLarge' : 'body';

  const getVariantStyles = () => {
    switch (variant) {
      case 'sage':
        return {
          backgroundColor: colors.softGreen,
          borderColor: colors.softGreen,
          textColor: colors.forest,
        };
      case 'ghost':
        return {
          backgroundColor: 'transparent',
          borderColor: 'transparent',
          textColor: colors.forest,
        };
      case 'outline':
      default:
        return {
          backgroundColor: colors.card,
          borderColor: colors.border,
          textColor: colors.forest,
        };
    }
  };

  const currentVariant = getVariantStyles();

  return (
    <Pressable
      onPress={isInteractive ? onPress : undefined}
      style={({ pressed }) => [
        styles.base,
        {
          height,
          backgroundColor: currentVariant.backgroundColor,
          borderColor: currentVariant.borderColor,
          borderWidth: variant === 'ghost' ? 0 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
          transform: [{ scale: pressed && isInteractive ? 0.99 : 1 }],
        },
        style,
      ]}
      android_ripple={
        isInteractive ? { color: 'rgba(22, 62, 50, 0.06)', borderless: false } : undefined
      }
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color={currentVariant.textColor} />
      ) : (
        <View style={styles.content}>
          {icon && (
            <View style={styles.iconContainer}>
              {typeof icon === 'string' ? <AppIcon name={icon} size={16} color={currentVariant.textColor} /> : icon}
            </View>
          )}
          <AppText
            variant={textSize}
            weight="semibold"
            color={currentVariant.textColor}
            style={[styles.text, textStyle]}
          >
            {title}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.button, // Measured 14px
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,       // Measured 0 20px
    overflow: 'hidden',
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
