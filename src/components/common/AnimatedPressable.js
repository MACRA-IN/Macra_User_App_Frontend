/**
 * AnimatedPressable Component
 * Micro-interaction wrapper providing smooth press scale feedback (0.97)
 * and clean desktop hover states.
 */

import React, { useRef, useState } from 'react';
import { Pressable, Animated, Platform, StyleSheet } from 'react-native';
import { easings, isReducedMotion } from '../../theme/motion';

export default function AnimatedPressable({
  children,
  onPress,
  style,
  hoverStyle,
  scaleDown = 0.97,
  disabled = false,
  ...props
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const [isHovered, setIsHovered] = useState(false);

  const handlePressIn = () => {
    if (disabled || isReducedMotion()) return;
    Animated.spring(scale, {
      toValue: scaleDown,
      ...easings.snappySpringConfig,
    }).start();
  };

  const handlePressOut = () => {
    if (disabled || isReducedMotion()) return;
    Animated.spring(scale, {
      toValue: 1,
      ...easings.bouncySpringConfig,
    }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      onHoverIn={() => Platform.OS === 'web' && setIsHovered(true)}
      onHoverOut={() => Platform.OS === 'web' && setIsHovered(false)}
      style={[
        Platform.OS === 'web' && { cursor: disabled ? 'not-allowed' : 'pointer' },
      ]}
      {...props}
    >
      <Animated.View
        style={[
          style,
          isHovered && hoverStyle,
          { transform: [{ scale }] },
        ]}
      >
        {typeof children === 'function' ? children({ hovered: isHovered }) : children}
      </Animated.View>
    </Pressable>
  );
}

