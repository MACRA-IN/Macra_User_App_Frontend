/**
 * Splash Screen (Root Entry)
 * Minimalist, Rich Botanical Aesthetic based on Macra Design System (Reference Image 01).
 * Features:
 * - Deep Forest Green background (#153A2D)
 * - Fine-line circular emblem framing delicate sprout icon
 * - Clean lowercase brand typography with letter-spaced nutritional tagline
 * - Warm terracotta amber dot accent
 * - Bottom slogan: "Fresh meals. Everyday nourishment."
 */

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, AccessibilityInfo, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppText, AppIcon } from '../components';
import { colors, typography } from '../theme';
import useCustomerStore from '../store/useCustomerStore';

export default function SplashScreen() {
  const router = useRouter();
  const isAuthenticated = useCustomerStore((state) => state.isAuthenticated);
  const isGuest = useCustomerStore((state) => state.customer?.isGuest);

  const emblemScaleAnim = useRef(new Animated.Value(0.85)).current;
  const emblemOpacityAnim = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(15)).current;
  const textOpacityAnim = useRef(new Animated.Value(0)).current;
  const footerOpacityAnim = useRef(new Animated.Value(0)).current;
  const exitOpacityAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let isMounted = true;

    const startAnimationSequence = (reduceMotion = false) => {
      if (reduceMotion) {
        emblemScaleAnim.setValue(1);
        emblemOpacityAnim.setValue(1);
        textTranslateY.setValue(0);
        textOpacityAnim.setValue(1);
        footerOpacityAnim.setValue(1);
        return;
      }

      Animated.sequence([
        // Phase 1: Emblem scale & fade in
        Animated.parallel([
          Animated.spring(emblemScaleAnim, {
            toValue: 1,
            friction: 7,
            tension: 35,
            useNativeDriver: true,
          }),
          Animated.timing(emblemOpacityAnim, {
            toValue: 1,
            duration: 700,
            useNativeDriver: true,
          }),
        ]),
        // Phase 2: Brand title & tagline upward reveal
        Animated.parallel([
          Animated.timing(textTranslateY, {
            toValue: 0,
            duration: 550,
            useNativeDriver: true,
          }),
          Animated.timing(textOpacityAnim, {
            toValue: 1,
            duration: 550,
            useNativeDriver: true,
          }),
          Animated.timing(footerOpacityAnim, {
            toValue: 1,
            duration: 650,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    };

    if (Platform.OS !== 'web' && AccessibilityInfo.isReduceMotionEnabled) {
      AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
        if (isMounted) startAnimationSequence(enabled);
      });
    } else {
      startAnimationSequence(false);
    }

    const transitionDelay = Platform.OS === 'web' ? 2200 : 2500;
    const timer = setTimeout(() => {
      if (isMounted) {
        if (Platform.OS === 'web' && typeof window !== 'undefined') {
          window.__MACRA_SPLASH_SEEN__ = true;
        }

        // Smooth exit crossfade
        Animated.timing(exitOpacityAnim, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        }).start(() => {
          if (isAuthenticated || isGuest) {
            router.replace('/home');
          } else {
            router.replace('/login');
          }
        });
      }
    }, transitionDelay);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [router, isAuthenticated, isGuest]);

  return (
    <Animated.View style={[styles.container, { opacity: exitOpacityAnim }]}>
      <StatusBar style="light" backgroundColor="#153A2D" />

      {/* Center Stage */}
      <View style={styles.centerStage}>
        {/* Fine-line Sprout Emblem */}
        <Animated.View
          style={[
            styles.emblemContainer,
            {
              opacity: emblemOpacityAnim,
              transform: [{ scale: emblemScaleAnim }],
            },
          ]}
        >
          <View style={styles.sproutCircle}>
            <AppIcon name="sprout" size={34} color="#FFFFFF" />
          </View>
        </Animated.View>

        {/* Lowercase Modern Brand Typography */}
        <Animated.View
          style={[
            styles.typographyContainer,
            {
              opacity: textOpacityAnim,
              transform: [{ translateY: textTranslateY }],
            },
          ]}
        >
          <AppText style={styles.brandTitle}>macra</AppText>
          <AppText style={styles.brandTagline}>HEALTHY FOOD, CLOSE TO HOME</AppText>
          <View style={styles.terracottaDot} />
        </Animated.View>
      </View>

      {/* Pinned Bottom Slogan */}
      <Animated.View style={[styles.bottomContainer, { opacity: footerOpacityAnim }]}>
        <AppText style={styles.bottomTagline}>Fresh meals. Everyday nourishment.</AppText>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.forest, // Figma Forest colors.primary
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerStage: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emblemContainer: {
    marginBottom: 28,
  },
  sproutCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typographyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 42,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: 1.5,
    lineHeight: 48,
    fontFamily: typography.headingFontFamily,
    includeFontPadding: false,
  },
  brandTagline: {
    fontSize: 10,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.72)',
    letterSpacing: 2.8,
    marginTop: 14,
    fontFamily: typography.bodyFontFamily,
    includeFontPadding: false,
  },
  terracottaDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.terracotta, // Figma Terracotta #E07945
    marginTop: 20,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 44 : 36,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  bottomTagline: {
    fontSize: 12,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.65)',
    letterSpacing: 0.4,
    fontFamily: typography.bodyFontFamily,
  },
});
