/**
 * MotionProgressBar Component
 * Powered by motion.dev spring-driven progress bar pattern (scaleX / spring tracking).
 * Matched to the Macra palette (Pastel Petal to Neon Pink).
 */

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Platform } from 'react-native';
import { colors, radius } from '../../theme';
import { isReducedMotion } from '../../theme/motion';

export default function MotionProgressBar({
  progress = 0, // 0.0 to 1.0 (or 0 to 100)
  height = 4,
  color = colors.neonPink,
  trackColor = '#F1F5F9',
  borderRadius = radius.pill,
  style,
}) {
  const normalizedProgress = progress > 1 ? Math.min(progress / 100, 1) : Math.max(0, Math.min(progress, 1));
  const progressAnim = useRef(new Animated.Value(normalizedProgress)).current;

  useEffect(() => {
    if (isReducedMotion()) {
      progressAnim.setValue(normalizedProgress);
      return;
    }

    Animated.spring(progressAnim, {
      toValue: normalizedProgress,
      tension: 65,
      friction: 11,
      useNativeDriver: false, // width/layout interpolation
    }).start();
  }, [normalizedProgress]);

  const widthPercent = progressAnim.interpolate
    ? progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0%', '100%'],
      })
    : `${normalizedProgress * 100}%`;

  return (
    <View
      style={[
        styles.track,
        {
          height,
          backgroundColor: trackColor,
          borderRadius,
        },
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.fill,
          {
            height,
            backgroundColor: color,
            borderRadius,
            width: widthPercent,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});

