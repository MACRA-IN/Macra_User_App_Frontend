/**
 * StaggerContainer & StaggerItem Components
 * Smooth staggered entrance for product lists and grids.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, Platform, View } from 'react-native';
import { durations, easings, isReducedMotion } from '../../theme/motion';

export function StaggerItem({
  children,
  index = 0,
  staggerMs = 28,
  duration = 200,
  style,
  ...props
}) {
  const opacity = useRef(new Animated.Value(isReducedMotion() ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(isReducedMotion() ? 0 : 10)).current;

  useEffect(() => {
    if (isReducedMotion()) return;

    const delay = Math.min(index * staggerMs, 220); // crisp responsive stagger

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        delay,
        easing: easings.decelerate,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration,
        delay,
        easing: easings.decelerate,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  }, [index]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity,
          transform: [{ translateY }],
        },
      ]}
      {...props}
    >
      {children}
    </Animated.View>
  );
}

export default function StaggerContainer({ children, style, ...props }) {
  return (
    <View style={style} {...props}>
      {children}
    </View>
  );
}

