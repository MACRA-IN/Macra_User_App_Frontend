/**
 * KokonutGradientButton Component
 * Inspired by @dorianbaffier / Kokonut UI Gradient Button (gradient-button.tsx)
 * 
 * Features:
 * - Multi-layer luminous gradient styling with subtle edge highlight.
 * - Tactile spring press feedback powered by Anime.js physics.
 * - Matched to the Macra palette: Neon Pink (#FF2B85), Pastel Petal (#FFCAE4), and Snow (#FFFBFC).
 */

import React, { useState } from 'react';
import { View, StyleSheet, Pressable, Platform, Animated } from 'react-native';
import { colors, radius, shadows, typography, spacing } from '../../theme';
import { isReducedMotion, easings } from '../../theme/motion';
import AppText from './AppText';

export default function KokonutGradientButton({
  children,
  label,
  icon,
  onPress,
  variant = 'pink', // 'pink' | 'outline' | 'dark'
  size = 'md', // 'sm' | 'md' | 'lg'
  disabled = false,
  style,
  textStyle,
  ...props
}) {
  const [isHovered, setIsHovered] = useState(false);
  const scale = React.useRef(new Animated.Value(1)).current;
  const reduced = isReducedMotion();

  const handlePressIn = () => {
    if (disabled || reduced) return;
    Animated.spring(scale, {
      toValue: 0.96,
      ...easings.snappySpringConfig,
    }).start();
  };

  const handlePressOut = () => {
    if (disabled || reduced) return;
    Animated.spring(scale, {
      toValue: 1,
      ...easings.bouncySpringConfig,
    }).start();
  };

  const isOutline = variant === 'outline';
  const isDark = variant === 'dark';

  const sizeHeights = {
    sm: 36,
    md: 44,
    lg: 52,
  };

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        onPress={disabled ? undefined : onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onHoverIn={() => Platform.OS === 'web' && setIsHovered(true)}
        onHoverOut={() => Platform.OS === 'web' && setIsHovered(false)}
        disabled={disabled}
        style={[
          styles.button,
          { height: sizeHeights[size] || 44 },
          isOutline ? styles.buttonOutline : isDark ? styles.buttonDark : styles.buttonPink,
          isHovered && (isOutline ? styles.hoverOutline : styles.hoverPink),
          disabled && styles.disabled,
          Platform.OS === 'web' && { cursor: disabled ? 'not-allowed' : 'pointer' },
        ]}
        {...props}
      >
        {/* Subtle top edge sheen (Kokonut hallmark) */}
        {!isOutline && <View style={styles.topSheen} />}

        <View style={styles.contentRow}>
          {icon && <View style={styles.iconWrap}>{icon}</View>}
          <AppText
            variant={size === 'lg' ? 'body' : 'caption'}
            weight="heavy"
            color={isOutline ? colors.neonPink : '#FFFFFF'}
            style={[styles.text, textStyle]}
          >
            {children || label}
          </AppText>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 14,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    ...shadows.subtle,
    ...Platform.select({
      web: {
        transition: 'all 0.18s cubic-bezier(0.22, 1, 0.36, 1)',
      },
    }),
  },
  buttonPink: {
    backgroundColor: colors.neonPink,
    borderWidth: 1,
    borderColor: '#FF65A7',
  },
  buttonOutline: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#FFCAE4',
  },
  buttonDark: {
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: 'rgba(255, 43, 133, 0.4)',
  },
  topSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  hoverPink: {
    ...Platform.select({
      web: {
        transform: 'translateY(-1px)',
        boxShadow: '0 6px 20px rgba(255, 43, 133, 0.32)',
      },
    }),
  },
  hoverOutline: {
    ...Platform.select({
      web: {
        backgroundColor: '#FFE8F2',
        borderColor: colors.neonPink,
      },
    }),
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    marginRight: 8,
  },
  text: {
    letterSpacing: 0.1,
  },
  disabled: {
    opacity: 0.5,
  },
});
