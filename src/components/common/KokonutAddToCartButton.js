/**
 * KokonutAddToCartButton Component
 * Inspired by @dorianbaffier / Kokonut UI Cart Button (cart-button.tsx)
 * 
 * Features:
 * - "Add +" button that smoothly expands in-place into a "− n +" stepper.
 * - The "+" icon stays anchored on the right, so a second tap lands exactly where the first did.
 * - At quantity = 1, the minus button displays a subtle trash/remove icon.
 * - Tactile spring micro-interactions powered by Anime.js physics.
 * - Matched to the Macra palette: Neon Pink (#FF2B85) and Pastel Petal (#FFE8F2).
 */

import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, Pressable, Animated, Platform } from 'react-native';
import { colors, radius, shadows, typography } from '../../theme';
import { isReducedMotion, easings } from '../../theme/motion';
import AppText from './AppText';
import AppIcon from './AppIcon';

export default function KokonutAddToCartButton({
  quantity = 0,
  onAdd,
  onIncrement,
  onDecrement,
  max = 10,
  disabled = false,
  style,
}) {
  const isExpanded = quantity > 0;
  const reduced = isReducedMotion();

  // Width & scale animation
  const animWidth = useRef(new Animated.Value(isExpanded ? 78 : 68)).current;
  const countScale = useRef(new Animated.Value(1)).current;
  const btnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduced) {
      animWidth.setValue(isExpanded ? 78 : 68);
      return;
    }

    Animated.spring(animWidth, {
      toValue: isExpanded ? 78 : 68,
      tension: 100,
      friction: 8,
      useNativeDriver: false,
    }).start();
  }, [isExpanded, reduced]);

  // Tactile pop when quantity changes
  useEffect(() => {
    if (quantity > 0 && !reduced) {
      Animated.sequence([
        Animated.timing(countScale, {
          toValue: 1.25,
          duration: 90,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.spring(countScale, {
          toValue: 1,
          ...easings.bouncySpringConfig,
        }),
      ]).start();
    }
  }, [quantity]);

  const handlePressIn = () => {
    if (reduced) return;
    Animated.spring(btnScale, {
      toValue: 0.94,
      ...easings.snappySpringConfig,
    }).start();
  };

  const handlePressOut = () => {
    if (reduced) return;
    Animated.spring(btnScale, {
      toValue: 1,
      ...easings.bouncySpringConfig,
    }).start();
  };

  if (disabled) {
    return (
      <View style={[styles.container, styles.disabledContainer, style]}>
        <AppText variant="tiny" weight="bold" color={colors.textMuted}>
          Sold out
        </AppText>
      </View>
    );
  }

  if (!isExpanded) {
    return (
      <Animated.View style={[{ transform: [{ scale: btnScale }] }, style]}>
        <Pressable
          onPress={onAdd}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={({ pressed }) => [
            styles.addButton,
            pressed && { opacity: 0.9 },
          ]}
          hitSlop={6}
          accessibilityLabel="Add item to basket"
        >
          <AppText variant="caption" weight="heavy" color="#FFFFFF" style={styles.addBtnText}>
            Add +
          </AppText>
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        styles.stepperContainer,
        { width: animWidth },
        style,
      ]}
    >
      {/* Minus / Trash button */}
      <Pressable
        onPress={onDecrement}
        style={({ pressed }) => [
          styles.stepperActionBtn,
          pressed && { opacity: 0.6, transform: [{ scale: 0.92 }] },
        ]}
        hitSlop={8}
        accessibilityLabel={quantity === 1 ? 'Remove item from basket' : 'Decrease quantity'}
      >
        <AppIcon
          name={quantity === 1 ? 'trash-2' : 'minus'}
          size={12}
          color={colors.neonPink}
        />
      </Pressable>

      {/* Rolling Quantity Value */}
      <Animated.View style={{ transform: [{ scale: countScale }] }}>
        <AppText
          variant="bodySmall"
          weight="heavy"
          color={colors.neonPink}
          style={styles.quantityText}
        >
          {quantity}
        </AppText>
      </Animated.View>

      {/* Plus button (anchored right so double taps land in place) */}
      <Pressable
        onPress={quantity < max ? onIncrement : undefined}
        disabled={quantity >= max}
        style={({ pressed }) => [
          styles.stepperActionBtn,
          pressed && quantity < max && { opacity: 0.6, transform: [{ scale: 0.92 }] },
          quantity >= max && { opacity: 0.4 },
        ]}
        hitSlop={8}
        accessibilityLabel="Increase quantity"
      >
        <AppIcon name="plus" size={12} color={colors.neonPink} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    backgroundColor: colors.neonPink,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.subtle,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFE8F2', // Macra soft pastel petal track
    borderWidth: 1,
    borderColor: '#FFCAE4',
    borderRadius: 10,
    height: 32,
    paddingHorizontal: 3,
  },
  stepperActionBtn: {
    width: 24,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityText: {
    fontSize: 12,
    fontWeight: '700',
    minWidth: 16,
    textAlign: 'center',
  },
  disabledContainer: {
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    paddingHorizontal: 10,
  },
});
