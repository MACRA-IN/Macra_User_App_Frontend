/**
 * Macra Food — Contemporary Premium Motion System
 * Powered by Julian Garnier's Anime.js Animation Architecture
 * 
 * Includes Anime.js easings (outExpo, inOutCubic, outBack, inOutSine),
 * Spring physics solvers, wave staggering calculations, timelines,
 * and haptic micro-interaction feedback.
 * 
 * Works seamlessly across React Native iOS/Android (native driver)
 * and React Native Web (JS fallback without RCTAnimation warnings).
 */

import { Animated, Easing, Platform, AccessibilityInfo } from 'react-native';

export const durations = {
  instant: 100,
  micro: 120,
  fast: 180,
  normal: 280,
  deliberate: 420,
  hero: 550,
  fluid: 650,
  shimmer: 1200,
};

/**
 * Julian Garnier Anime.js Easing Formulas & Curves
 */
export const animeEasings = {
  // Anime.js signature entrance curve: smooth rapid acceleration with long natural deceleration
  outExpo: Easing.bezier(0.16, 1, 0.3, 1),
  // Organic motion for layout transitions & slides
  outCubic: Easing.bezier(0.33, 1, 0.68, 1),
  // Acceleration then deceleration for continuous or looping motions (e.g. delivery route bike)
  inOutCubic: Easing.bezier(0.65, 0, 0.35, 1),
  // Overshoot pop easing for badges, hearts, buttons
  outBack: Easing.bezier(0.34, 1.56, 0.64, 1),
  // Harmonious sinusoidal wave for radar pulses and breathing indicators
  inOutSine: Easing.bezier(0.37, 0, 0.63, 1),
  // Subtle deceleration for cards
  outQuint: Easing.bezier(0.22, 1, 0.36, 1),
};

export const easings = {
  // Backward-compatible standard curves
  decelerate: animeEasings.outExpo,
  accelerate: Easing.bezier(0.4, 0.0, 1.0, 1.0),
  standard: Easing.bezier(0.2, 0.0, 0.0, 1.0),
  
  // Anime.js specific curves
  outExpo: animeEasings.outExpo,
  outCubic: animeEasings.outCubic,
  inOutCubic: animeEasings.inOutCubic,
  outBack: animeEasings.outBack,
  inOutSine: animeEasings.inOutSine,
  outQuint: animeEasings.outQuint,

  // Spring physics configurations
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
  bouncySpringConfig: {
    tension: 85,
    friction: 6,
    useNativeDriver: Platform.OS !== 'web',
  },
  snappySpringConfig: {
    tension: 120,
    friction: 8,
    useNativeDriver: Platform.OS !== 'web',
  },
  gentleSpringConfig: {
    tension: 50,
    friction: 9,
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
 * Anime.js Stagger Calculation Utility
 * Produces smooth staggered delay cascades for cards, grids, and list items.
 */
export function animeStagger(interval = 28, { from = 'first', start = 0, max = 240 } = {}) {
  return (index, total = 10) => {
    let fromIndex = 0;
    if (from === 'last') fromIndex = total - 1;
    else if (from === 'center') fromIndex = (total - 1) / 2;
    const distance = Math.abs(fromIndex - index);
    return Math.min(start + distance * interval, max);
  };
}

/**
 * Anime.js Timeline Sequencer
 * Orchestrates multi-step choreographed transitions without nested callback pyramids.
 */
export function animeTimeline() {
  const steps = [];
  return {
    add(callback, offsetMs = 0) {
      steps.push({ callback, offsetMs });
      return this;
    },
    play(onComplete) {
      if (isReducedMotion()) {
        steps.forEach(({ callback }) => callback && callback());
        if (onComplete) onComplete();
        return;
      }
      let currentDelay = 0;
      steps.forEach(({ callback, offsetMs }) => {
        currentDelay += offsetMs;
        setTimeout(() => {
          if (typeof callback === 'function') callback();
        }, currentDelay);
      });
      if (onComplete) {
        setTimeout(onComplete, currentDelay + 250);
      }
    },
  };
}

/**
 * Anime.js Reusable Fade In Animation (Using outExpo easing)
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
    easing: animeEasings.outExpo,
    useNativeDriver: Platform.OS !== 'web',
  });
}

/**
 * Anime.js Reusable Slide Up Animation (Using outExpo easing)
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
    easing: animeEasings.outExpo,
    useNativeDriver: Platform.OS !== 'web',
  });
}

/**
 * Anime.js Tactile Spring Pop with outBack overshoot
 * Used for heart favorite toggles, add-to-cart clicks, and tag selections.
 */
export function animePop(value, onComplete) {
  if (isReducedMotion()) {
    value.setValue(1);
    if (onComplete) onComplete();
    return;
  }
  Animated.sequence([
    Animated.timing(value, {
      toValue: 1.24,
      duration: 110,
      easing: animeEasings.outBack,
      useNativeDriver: Platform.OS !== 'web',
    }),
    Animated.spring(value, {
      toValue: 1,
      ...easings.bouncySpringConfig,
    }),
  ]).start(onComplete);
}

/**
 * Backward compatible scalePop alias using Anime.js pop physics
 */
export function scalePop(value, onComplete) {
  return animePop(value, onComplete);
}

/**
 * Anime.js Continuous Breathing Radar Pulse
 * Used for live GPS route beacon, rider status, and active order stage radar.
 */
export function animePulse(value, { min = 1.0, max = 1.38, duration = 1400 } = {}) {
  if (isReducedMotion()) return null;
  const loop = Animated.loop(
    Animated.sequence([
      Animated.timing(value, {
        toValue: max,
        duration: duration / 2,
        easing: animeEasings.inOutSine,
        useNativeDriver: false, // transform/scale on complex views
      }),
      Animated.timing(value, {
        toValue: min,
        duration: duration / 2,
        easing: animeEasings.inOutSine,
        useNativeDriver: false,
      }),
    ])
  );
  loop.start();
  return loop;
}

/**
 * Anime.js Tactile Press Bounce
 * Squeezes down on finger touch and springs back organically.
 */
export function animePressBounce(value, pressed, { scaleDown = 0.95 } = {}) {
  if (isReducedMotion()) return;
  Animated.spring(value, {
    toValue: pressed ? scaleDown : 1,
    tension: 110,
    friction: 7,
    useNativeDriver: Platform.OS !== 'web',
  }).start();
}

/**
 * Backward compatible pressBounce alias
 */
export function pressBounce(value, pressed) {
  return animePressBounce(value, pressed);
}

export const motion = {
  durations,
  easings,
  animeEasings,
  animeStagger,
  animeTimeline,
  animePop,
  animePulse,
  animePressBounce,
  isReducedMotion,
  fadeIn,
  slideUp,
  scalePop,
  pressBounce,
};

export default motion;
