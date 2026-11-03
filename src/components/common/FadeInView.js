/**
 * FadeInView Component
 * Provides smooth, declarative entrance animations with subtle vertical translation.
 * Respects reduced-motion preferences.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, Platform } from 'react-native';
import { durations, easings, isReducedMotion } from '../../theme/motion';

export default function FadeInView({
  children,
  duration = 200,
  delay = 0,
  slideDistance = 8,
  direction = 'up',
  style,
  ...props
}) {
  const opacity = useRef(new Animated.Value(isReducedMotion() ? 1 : 0)).current;
  const initialTranslate = direction === 'up' ? slideDistance : -slideDistance;
  const translateY = useRef(new Animated.Value(isReducedMotion() ? 0 : initialTranslate)).current;

  useEffect(() => {
    if (isReducedMotion()) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }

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
  }, [delay, duration]);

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

