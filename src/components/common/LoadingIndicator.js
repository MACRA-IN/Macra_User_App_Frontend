/**
 * LoadingIndicator Component
 * Powered by motion.dev loading patterns matched to the Macra brand palette:
 * - Jumping / Bouncing Dots (default): 3 staggered harmonic dots in Neon Pink, Vibrant Pink, and Pastel Petal.
 * - Circle Spinner (inline/small): Smooth rotating ring loader with glowing accent track.
 * - Pulse Halo: Central jewel with breathing radial halo.
 * 
 * Fully backwards compatible with existing props (size, color, message, fullscreen, style).
 */

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Platform, Easing } from 'react-native';
import { colors, spacing, radius } from '../../theme';
import { isReducedMotion } from '../../theme/motion';
import AppText from './AppText';

export default function LoadingIndicator({
  message = 'Loading...',
  size = 'large',
  color = colors.neonPink,
  variant, // 'dots' | 'spinner' | 'pulse'
  fullscreen = false,
  style,
}) {
  const isSmall = size === 'small';
  const effectiveVariant = variant || (isSmall ? 'spinner' : 'dots');
  const reduced = isReducedMotion();

  // Spinner rotation
  const rotateAnim = useRef(new Animated.Value(0)).current;

  // Jumping dots animations (Motion.dev staggered jumping dots)
  const dot1Y = useRef(new Animated.Value(0)).current;
  const dot2Y = useRef(new Animated.Value(0)).current;
  const dot3Y = useRef(new Animated.Value(0)).current;

  // Pulse halo animation
  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.7)).current;

  useEffect(() => {
    if (reduced) return;

    let cleanups = [];

    if (effectiveVariant === 'spinner') {
      const spinLoop = Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.linear,
          useNativeDriver: Platform.OS !== 'web',
        })
      );
      spinLoop.start();
      cleanups.push(() => spinLoop.stop());
    } else if (effectiveVariant === 'pulse') {
      const pulseLoop = Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(pulseScale, {
              toValue: 1.5,
              duration: 900,
              easing: Easing.bezier(0.2, 0.0, 0.0, 1.0),
              useNativeDriver: Platform.OS !== 'web',
            }),
            Animated.timing(pulseScale, {
              toValue: 1.0,
              duration: 900,
              easing: Easing.bezier(0.2, 0.0, 0.0, 1.0),
              useNativeDriver: Platform.OS !== 'web',
            }),
          ]),
          Animated.sequence([
            Animated.timing(pulseOpacity, {
              toValue: 0.2,
              duration: 900,
              useNativeDriver: Platform.OS !== 'web',
            }),
            Animated.timing(pulseOpacity, {
              toValue: 0.7,
              duration: 900,
              useNativeDriver: Platform.OS !== 'web',
            }),
          ]),
        ])
      );
      pulseLoop.start();
      cleanups.push(() => pulseLoop.stop());
    } else {
      // Motion.dev Jumping Dots
      const createDotBounce = (animVal, delayMs) => {
        return Animated.loop(
          Animated.sequence([
            Animated.delay(delayMs),
            Animated.timing(animVal, {
              toValue: -8,
              duration: 320,
              easing: Easing.bezier(0.33, 1, 0.68, 1),
              useNativeDriver: Platform.OS !== 'web',
            }),
            Animated.timing(animVal, {
              toValue: 0,
              duration: 320,
              easing: Easing.bezier(0.32, 0, 0.67, 0),
              useNativeDriver: Platform.OS !== 'web',
            }),
            Animated.delay(Math.max(0, 320 - delayMs)),
          ])
        );
      };

      const loop1 = createDotBounce(dot1Y, 0);
      const loop2 = createDotBounce(dot2Y, 140);
      const loop3 = createDotBounce(dot3Y, 280);

      loop1.start();
      loop2.start();
      loop3.start();

      cleanups.push(() => {
        loop1.stop();
        loop2.stop();
        loop3.stop();
      });
    }

    return () => {
      cleanups.forEach((fn) => fn && fn());
    };
  }, [effectiveVariant, reduced]);

  // Safe interpolate for spinner (guarding Node test runner mock)
  const spinInterpolation = rotateAnim.interpolate
    ? rotateAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg'],
      })
    : '0deg';

  const spinnerDimension = typeof size === 'number' ? size : isSmall ? 18 : 34;

  return (
    <View
      style={[
        styles.container,
        fullscreen ? styles.fullscreen : styles.inline,
        style,
      ]}
    >
      {effectiveVariant === 'spinner' ? (
        <Animated.View
          style={[
            styles.spinnerRing,
            {
              width: spinnerDimension,
              height: spinnerDimension,
              borderRadius: spinnerDimension / 2,
              borderTopColor: color,
              borderRightColor: color,
              transform: [{ rotate: spinInterpolation }],
            },
          ]}
        />
      ) : effectiveVariant === 'pulse' ? (
        <View style={styles.pulseContainer}>
          <Animated.View
            style={[
              styles.pulseRing,
              {
                borderColor: color,
                transform: [{ scale: pulseScale }],
                opacity: pulseOpacity,
              },
            ]}
          />
          <View style={[styles.pulseCenterDot, { backgroundColor: color }]} />
        </View>
      ) : (
        /* Motion.dev Jumping Dots in Macra Palette */
        <View style={styles.dotsRow}>
          <Animated.View
            style={[
              styles.dot,
              {
                backgroundColor: colors.neonPink,
                transform: [{ translateY: dot1Y }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.dot,
              {
                backgroundColor: '#FF65A7', // Mid-tone vibrant pink
                transform: [{ translateY: dot2Y }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.dot,
              {
                backgroundColor: colors.pastelPetal,
                transform: [{ translateY: dot3Y }],
              },
            ]}
          />
        </View>
      )}

      {message ? (
        <AppText
          variant={isSmall ? 'tiny' : 'caption'}
          weight="bold"
          color={colors.textSecondary}
          style={styles.message}
        >
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  inline: {
    paddingVertical: spacing.md,
  },
  fullscreen: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 251, 252, 0.88)', // Calming Snow tint backdrop
    zIndex: 999,
  },
  // Jumping dots
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 24,
    gap: 8,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.neonPink,
  },
  // Ring Spinner
  spinnerRing: {
    borderWidth: 2.5,
    borderColor: '#FFE8F2', // Soft pastel track
    borderBottomColor: 'transparent',
    borderLeftColor: 'transparent',
  },
  // Pulse
  pulseContainer: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
  },
  pulseCenterDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  message: {
    marginTop: spacing.sm,
    textAlign: 'center',
  },
});
