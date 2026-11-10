/**
 * StaggerContainer & StaggerItem Components
 * Smooth staggered entrance for product lists and grids
 * Powered by Anime.js Staggering & outExpo Easing Curves.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, Platform, View } from 'react-native';
import { animeEasings, animeStagger, isReducedMotion } from '../../theme/motion';

const defaultStaggerCalc = animeStagger(28, { max: 220 });

export function StaggerItem({
  children,
  index = 0,
  staggerMs = 28,
  duration = 220,
  style,
  ...props
}) {
  const opacity = useRef(new Animated.Value(isReducedMotion() ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(isReducedMotion() ? 0 : 10)).current;

  useEffect(() => {
    if (isReducedMotion()) return;

    const delay = staggerMs === 28 ? defaultStaggerCalc(index) : Math.min(index * staggerMs, 240);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        delay,
        easing: animeEasings.outExpo,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration,
        delay,
        easing: animeEasings.outExpo,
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
