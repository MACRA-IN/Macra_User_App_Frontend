/**
 * SkeletonLoader Component
 * Powered by motion.dev shimmer wave principles matched to Macra's palette:
 * Smooth opacity/luminosity pulse on slate-50/100 surfaces with pastel petal hints.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet } from 'react-native';
import colors from '../../theme/colors';
import radius from '../../theme/radius';
import { durations, isReducedMotion } from '../../theme/motion';

export default function SkeletonLoader({
  width = '100%',
  height = 20,
  borderRadius = radius.md,
  style,
}) {
  const shimmerOpacity = useRef(new Animated.Value(0.42)).current;

  useEffect(() => {
    if (isReducedMotion()) return;

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerOpacity, {
          toValue: 0.88,
          duration: 650,
          easing: (t) => t * t * (3 - 2 * t), // Smooth smoothstep easing
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(shimmerOpacity, {
          toValue: 0.42,
          duration: 650,
          easing: (t) => t * t * (3 - 2 * t),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    pulse.start();

    return () => pulse.stop();
  }, []);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
          opacity: shimmerOpacity,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: '#E2E8F0', // Neutral calm slate placeholder
    overflow: 'hidden',
  },
});
