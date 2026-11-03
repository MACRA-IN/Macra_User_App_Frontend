/**
 * AppLogo - Official Macra Food Contemporary Brand Presentation
 * Professional text-based wordmark and brand mark with customizable sizing and themes.
 * Zero external image dependencies, 100% scalable and accessible.
 */

import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import colors from '../../theme/colors';
import AppText from './AppText';

export default function AppLogo({
  size = 'medium', // 'small' | 'medium' | 'large' | 'hero'
  variant = 'dark', // 'dark' (on light backgrounds) | 'light' (on dark backgrounds) | 'gold'
  showTagline = false,
  style,
  onPress,
}) {
  const isLight = variant === 'light';
  const textColor = isLight ? colors.surface : colors.primary;
  const accentColor = colors.accent;

  const sizeScales = {
    small: { titleSize: 18, dotSize: 5, tagSize: 8, gap: 4 },
    medium: { titleSize: 22, dotSize: 6, tagSize: 9, gap: 5 },
    large: { titleSize: 28, dotSize: 7, tagSize: 10, gap: 6 },
    hero: { titleSize: 38, dotSize: 10, tagSize: 12, gap: 8 },
  };

  const scale = sizeScales[size] || sizeScales.medium;

  const content = (
    <View style={[styles.container, style]}>
      {/* Brand Wordmark Row */}
      <View style={styles.wordmarkRow}>
        <AppText
          style={[
            styles.brandTitle,
            {
              fontSize: scale.titleSize,
              color: textColor,
              letterSpacing: 2,
            },
          ]}
        >
          MACRA
        </AppText>

        {/* Brand Accent Dot */}
        <View
          style={[
            styles.brandDot,
            {
              width: scale.dotSize,
              height: scale.dotSize,
              borderRadius: scale.dotSize / 2,
              backgroundColor: accentColor,
              marginBottom: scale.dotSize * 0.4,
              marginHorizontal: scale.gap,
            },
          ]}
        />

        <AppText
          style={[
            styles.foodLabel,
            {
              fontSize: scale.titleSize * 0.72,
              color: accentColor,
              letterSpacing: 3,
            },
          ]}
        >
          FOOD
        </AppText>
      </View>

      {/* Optional Tagline */}
      {showTagline && (
        <AppText
          style={[
            styles.tagline,
            {
              fontSize: scale.tagSize,
              color: isLight ? colors.textMuted : colors.textSecondary,
              letterSpacing: 1.5,
            },
          ]}
        >
          CONTEMPORARY CLEAN NUTRITION
        </AppText>
      )}
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} hitSlop={8}>
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  brandTitle: {
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  brandDot: {
    alignSelf: 'center',
  },
  foodLabel: {
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  tagline: {
    fontWeight: '700',
    textTransform: 'uppercase',
    marginTop: 2,
  },
});
