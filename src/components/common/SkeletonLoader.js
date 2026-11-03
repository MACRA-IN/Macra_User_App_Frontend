/**
 * SkeletonLoader Component
 * Pulsing placeholder skeleton for data-loading states.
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
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    if (isReducedMotion()) return;

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.85,
          duration: durations.shimmer / 2,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: durations.shimmer / 2,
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
          opacity,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: colors.border,
  },
});

