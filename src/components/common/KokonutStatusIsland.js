/**
 * KokonutStatusIsland Component
 * Inspired by @dorianbaffier / Kokonut UI Status Island (status-island.tsx)
 * 
 * Features:
 * - Floating dynamic status island for ongoing orders.
 * - Pulsing live activity indicator in Neon Pink.
 * - Stage title, subtext, and ETA pill.
 * - Smooth spring entrance & tactile tap to view order tracking.
 */

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Pressable, Animated, Platform } from 'react-native';
import { colors, radius, shadows, typography, spacing } from '../../theme';
import { isReducedMotion, animeEasings } from '../../theme/motion';
import AppText from './AppText';
import AppIcon from './AppIcon';

export default function KokonutStatusIsland({
  title = 'Order in progress',
  subtext = 'Cooking your fresh meal',
  eta = '12 min',
  onPress,
  style,
}) {
  const reduced = isReducedMotion();
  const slideAnim = useRef(new Animated.Value(20)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduced) {
      slideAnim.setValue(0);
      opacityAnim.setValue(1);
      return;
    }

    // Entrance
    Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 350,
        easing: animeEasings.outExpo,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 80,
        friction: 8,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();

    // Breathing pulse for the live dot
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.4,
          duration: 800,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    pulseLoop.start();

    return () => pulseLoop.stop();
  }, [reduced]);

  return (
    <Animated.View
      style={[
        styles.islandWrapper,
        {
          opacity: opacityAnim,
          transform: [{ translateY: slideAnim }],
        },
        style,
      ]}
    >
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.islandBody,
          pressed && { opacity: 0.92, transform: [{ scale: 0.985 }] },
        ]}
      >
        {/* Pulsing Live Activity Indicator */}
        <View style={styles.indicatorContainer}>
          <Animated.View
            style={[
              styles.pulseRing,
              { transform: [{ scale: pulseAnim }] },
            ]}
          />
          <View style={styles.centerDot} />
        </View>

        {/* Text information */}
        <View style={styles.textContainer}>
          <AppText variant="caption" weight="heavy" color={colors.textPrimary} numberOfLines={1}>
            {title}
          </AppText>
          <AppText variant="tiny" color={colors.textSecondary} numberOfLines={1}>
            {subtext}
          </AppText>
        </View>

        {/* ETA pill */}
        {eta && (
          <View style={styles.etaPill}>
            <AppText variant="tiny" weight="heavy" color={colors.neonPink}>
              ETA {eta}
            </AppText>
          </View>
        )}

        <AppIcon name="chevron-right" size={14} color={colors.textMuted} style={{ marginLeft: 6 }} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  islandWrapper: {
    width: '100%',
    paddingHorizontal: spacing.md,
  },
  islandBody: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FFCAE4', // Pastel petal border sheen
    paddingVertical: 10,
    paddingHorizontal: 14,
    ...shadows.elevated,
    ...Platform.select({
      web: {
        transition: 'all 0.2s cubic-bezier(0.22, 1, 0.36, 1)',
      },
    }),
  },
  indicatorContainer: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  pulseRing: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 43, 133, 0.25)',
  },
  centerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.neonPink,
  },
  textContainer: {
    flex: 1,
  },
  etaPill: {
    backgroundColor: '#FFE8F2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFCAE4',
  },
});
