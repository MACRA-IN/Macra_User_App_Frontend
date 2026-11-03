/**
 * Macra Food — Contemporary Premium Motion System
 * 
 * Reusable animation presets, durations, easing curves, and reduced-motion support.
 * Compatible with React Native Animated & Web CSS transitions.
 */

import { Animated, Easing, Platform, AccessibilityInfo } from 'react-native';

export const durations = {
  instant: 100,
  fast: 180,
  normal: 280,
  deliberate: 420,
  hero: 550,
  shimmer: 1200,
};

export const easings = {
  // Natural deceleration for entrance
  decelerate: Easing.bezier(0.0, 0.0, 0.2, 1.0),
  // Acceleration for exits
  accelerate: Easing.bezier(0.4, 0.0, 1.0, 1.0),
  // Standard smooth curve for layout transitions
  standard: Easing.bezier(0.2, 0.0, 0.0, 1.0),
  // Subtle bouncy spring
  springConfig: {
    tension: 68,
    friction: 10,
    useNativeDriver: Platform.OS !== 'web',
  },
  tightSpringConfig: {
    tension: 100,
    friction: 8,
    useNativeDriver: Platform.OS !== 'web',
  },
};

/**
 * Check if the user has requested reduced motion.
 */
let _prefersReducedMotion = typeof window === 'undefined';
if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
  const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  _prefersReducedMotion = mediaQuery.matches;
  if (mediaQuery.addEventListener) {
    mediaQuery.addEventListener('change', (e) => {
      _prefersReducedMotion = e.matches;
    });
  }
} else if (Platform.OS !== 'web' && typeof window !== 'undefined') {
  AccessibilityInfo.isReduceMotionEnabled?.().then((enabled) => {
    _prefersReducedMotion = !!enabled;
  });
}

export function isReducedMotion() {
  return _prefersReducedMotion;
}

/**
 * Reusable fade in animation
 */
export function fadeIn(value, duration = durations.normal, delay = 0) {
  if (isReducedMotion()) {
    value.setValue(1);
    return { start: (cb) => cb && cb({ finished: true }) };
  }
  return Animated.timing(value, {
    toValue: 1,
    duration,
    delay,
    easing: easings.decelerate,
    useNativeDriver: Platform.OS !== 'web',
  });
}

/**
 * Reusable slide up animation
 */
export function slideUp(value, toValue = 0, duration = durations.normal, delay = 0) {
  if (isReducedMotion()) {
    value.setValue(toValue);
    return { start: (cb) => cb && cb({ finished: true }) };
  }
  return Animated.timing(value, {
    toValue,
    duration,
    delay,
    easing: easings.decelerate,
    useNativeDriver: Platform.OS !== 'web',
  });
}

/**
 * Spring scale pop (e.g. for add to cart, favourite toggle, coupon applied)
 */
export function scalePop(value, onComplete) {
  if (isReducedMotion()) {
    value.setValue(1);
    if (onComplete) onComplete();
    return;
  }
  Animated.sequence([
    Animated.timing(value, {
      toValue: 1.15,
      duration: durations.fast / 2,
      easing: easings.accelerate,
      useNativeDriver: Platform.OS !== 'web',
    }),
    Animated.spring(value, {
      toValue: 1,
      ...easings.springConfig,
      useNativeDriver: Platform.OS !== 'web',
    }),
  ]).start(onComplete);
}

/**
 * Tactile button/card press bounce
 */
export function pressBounce(value, pressed) {
  if (isReducedMotion()) return;
  Animated.spring(value, {
    toValue: pressed ? 0.96 : 1,
    friction: 7,
    tension: 85,
    useNativeDriver: Platform.OS !== 'web',
  }).start();
}

export const motion = {
  durations,
  easings,
  isReducedMotion,
  fadeIn,
  slideUp,
  scalePop,
  pressBounce,
};

export default motion;
