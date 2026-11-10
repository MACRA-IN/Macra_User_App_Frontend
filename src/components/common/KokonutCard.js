/**
 * KokonutCard Component
 * Inspired by @dorianbaffier / Kokonut UI Cards (liquid-glass-card.tsx & card-field.tsx)
 * 
 * Features:
 * - Multi-layer luminous border with subtle Neon Pink / Pastel Petal sheen.
 * - Clean surface backdrop (#FFFFFF) with calm neutral elevation shadows.
 * - Interactive desktop hover elevation with smooth CSS / spring transitions.
 * - Nested radius compliance (16px).
 */

import React, { useState } from 'react';
import { View, StyleSheet, Platform, Pressable } from 'react-native';
import { colors, radius, shadows, spacing } from '../../theme';

export default function KokonutCard({
  children,
  onPress,
  variant = 'default', // 'default' | 'elevated' | 'glass'
  glow = false,
  style,
  hoverStyle,
  ...props
}) {
  const [isHovered, setIsHovered] = useState(false);

  const cardContent = (
    <View
      style={[
        styles.card,
        variant === 'elevated' && styles.cardElevated,
        variant === 'glass' && styles.cardGlass,
        glow && styles.cardGlow,
        isHovered && [styles.cardHovered, hoverStyle],
        style,
      ]}
      {...props}
    >
      {/* Subtle top border sheen */}
      <View style={styles.topSheen} />
      {children}
    </View>
  );

  if (!onPress) {
    if (Platform.OS === 'web') {
      return (
        <View
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {cardContent}
        </View>
      );
    }
    return cardContent;
  }

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => Platform.OS === 'web' && setIsHovered(true)}
      onHoverOut={() => Platform.OS === 'web' && setIsHovered(false)}
      style={({ pressed }) => [
        Platform.OS === 'web' && { cursor: 'pointer' },
        pressed && { transform: [{ scale: 0.985 }], opacity: 0.96 },
      ]}
    >
      {cardContent}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: spacing.md,
    position: 'relative',
    overflow: 'hidden',
    ...shadows.card,
    ...Platform.select({
      web: {
        transition: 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease',
      },
    }),
  },
  cardElevated: {
    ...shadows.elevated,
    borderColor: '#CBD5E1',
  },
  cardGlass: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderColor: 'rgba(255, 202, 228, 0.45)', // Pastel petal border sheen
  },
  cardGlow: {
    borderColor: 'rgba(255, 43, 133, 0.25)',
  },
  cardHovered: {
    ...Platform.select({
      web: {
        transform: 'translateY(-2px)',
        boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
        borderColor: '#FFCAE4',
      },
    }),
  },
  topSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1.5,
    backgroundColor: 'rgba(255, 202, 228, 0.6)', // Subtle pastel petal top edge highlight
  },
});
