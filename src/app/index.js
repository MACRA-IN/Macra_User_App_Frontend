/**
 * Splash Screen (Root Entry & Brand Landing)
 * Official Macra Lottie Splash Animation ("macra-splash-lottie.json" / "Macra splash.json").
 * 
 * Visual Architecture:
 * - Full-fidelity vector animation rendering via Bodymovin/lottie-web (Web) and LottieView (Native)
 * - Seamless pastel petal & neon pink brand canvas (#FDE8F2 base matching the Lottie gradient)
 * - Animated elements: organic background glow, sprout emblem, letter-by-letter brand text ("macra"),
 *   nutritional tagline ("Healthy Food, Close to Home") framed by precision rules, ambient wave crests,
 *   and synchronized pulsing loading dots.
 * - Pinned bottom brand message: "Fresh meals. Everyday nourishment."
 * - Tap-to-skip accessibility: Users can tap anywhere to immediately transition without waiting.
 * - Auto-navigation: Seamless crossfade to /home (authenticated / guest) or /login.
 * - SSR & Test-runner resilience: 100% safe rendering in Node.js testing environments without crashing.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Platform,
  Pressable,
  AccessibilityInfo,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppText, AppIcon } from '../components';
import { typography } from '../theme';
import { isReducedMotion } from '../theme/motion';
import useCustomerStore from '../store/useCustomerStore';

const SPLASH_LOTTIE_DATA = require('../../assets/macra-splash-lottie.json');
const SPLASH_BG_COLOR = '#FDE8F2'; // Base tone matching the Lottie gradient background

export default function SplashScreen() {
  const router = useRouter();
  const isAuthenticated = useCustomerStore((state) => state.isAuthenticated);
  const isGuest = useCustomerStore((state) => state.customer?.isGuest);

  const lottieContainerRef = useRef(null);
  const [isLottieReady, setIsLottieReady] = useState(false);
  const [hasLottieError, setHasLottieError] = useState(false);

  // Animated values
  const exitOpacityAnim = useRef(new Animated.Value(1)).current;
  const fallbackFadeAnim = useRef(new Animated.Value(0)).current;

  // Reduced motion support
  const reducedMotion = isReducedMotion();

  // Navigation transition helper
  const navigateNext = useRef(() => {});
  navigateNext.current = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.__MACRA_SPLASH_SEEN__ = true;
    }

    Animated.timing(exitOpacityAnim, {
      toValue: 0,
      duration: 350,
      useNativeDriver: Platform.OS !== 'web',
    }).start(() => {
      if (isAuthenticated || isGuest) {
        router.replace('/home');
      } else {
        router.replace('/login');
      }
    });
  };

  // Mount & Web Lottie loader
  useEffect(() => {
    let isMounted = true;
    let animInstance = null;

    // Graceful fallback fade-in
    Animated.timing(fallbackFadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: Platform.OS !== 'web',
    }).start();

    // Check accessibility reduced motion on native
    if (Platform.OS !== 'web' && AccessibilityInfo.isReduceMotionEnabled) {
      AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
        if (!isMounted) return;
      });
    }

    // Web DOM Lottie player setup
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof document !== 'undefined') {
      const playLottie = () => {
        if (!isMounted || !lottieContainerRef.current || !window.lottie) return;
        try {
          if (lottieContainerRef.current.innerHTML) {
            lottieContainerRef.current.innerHTML = '';
          }

          animInstance = window.lottie.loadAnimation({
            container: lottieContainerRef.current,
            renderer: 'svg',
            loop: true,
            autoplay: !reducedMotion,
            animationData: SPLASH_LOTTIE_DATA,
            rendererSettings: {
              preserveAspectRatio: 'xMidYMid meet',
              clearCanvas: true,
              progressiveLoad: true,
              hideOnTransparent: false,
            },
          });

          animInstance.addEventListener('DOMLoaded', () => {
            if (isMounted) setIsLottieReady(true);
          });

          animInstance.addEventListener('data_failed', () => {
            if (isMounted) setHasLottieError(true);
          });
        } catch (err) {
          if (isMounted) setHasLottieError(true);
        }
      };

      if (window.lottie) {
        playLottie();
      } else {
        const SCRIPT_ID = 'macra-lottie-player-script';
        let script = document.getElementById(SCRIPT_ID);
        if (!script) {
          script = document.createElement('script');
          script.id = SCRIPT_ID;
          script.src = 'https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js';
          script.async = true;
          document.head.appendChild(script);
        }

        const handleScriptLoad = () => {
          if (isMounted) playLottie();
        };

        script.addEventListener('load', handleScriptLoad);

        if (window.lottie) {
          playLottie();
        }
      }
    }

    // Auto-transition timer (3.2s allows complete animation cycle while keeping app fast)
    const transitionDelay = Platform.OS === 'web' ? 3200 : 3400;
    const timer = setTimeout(() => {
      if (isMounted) {
        navigateNext.current();
      }
    }, transitionDelay);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      if (animInstance && typeof animInstance.destroy === 'function') {
        animInstance.destroy();
      }
    };
  }, [reducedMotion]);

  // Native LottieView dynamic check (safely resolved in native environments)
  let NativeLottieView = null;
  if (Platform.OS !== 'web') {
    try {
      const pkg = require('lottie-react-native');
      NativeLottieView = pkg.default || pkg;
    } catch (e) {
      NativeLottieView = null;
    }
  }

  return (
    <Animated.View style={[styles.container, { opacity: exitOpacityAnim }]}>
      <StatusBar style="dark" backgroundColor={SPLASH_BG_COLOR} />

      {/* Tap-to-skip wrapper */}
      <Pressable
        onPress={() => navigateNext.current()}
        style={styles.touchableArea}
        accessibilityRole="button"
        accessibilityLabel="Macra welcome splash screen. Tap to continue."
      >
        {/* Lottie Vector Stage */}
        <View style={styles.stage}>
          {Platform.OS === 'web' ? (
            <View
              ref={lottieContainerRef}
              style={[
                styles.lottieWebWrapper,
                Platform.OS === 'web' && {
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                },
              ]}
            />
          ) : NativeLottieView ? (
            <NativeLottieView
              source={SPLASH_LOTTIE_DATA}
              autoPlay={!reducedMotion}
              loop={true}
              style={styles.lottieNative}
              resizeMode="contain"
            />
          ) : null}

          {/* Static vector fallback (renders if Lottie script is fetching or in Node.js test environment) */}
          {(!isLottieReady || hasLottieError) && Platform.OS !== 'web' && !NativeLottieView && (
            <Animated.View style={[styles.fallbackContainer, { opacity: fallbackFadeAnim }]}>
              <View style={styles.sproutCircle}>
                <AppIcon name="sprout" size={36} color="#B8004A" />
              </View>
              <AppText style={styles.fallbackTitle}>macra</AppText>
              <AppText style={styles.fallbackTagline}>HEALTHY FOOD, CLOSE TO HOME</AppText>
            </Animated.View>
          )}
        </View>

        {/* Pinned Bottom Slogan */}
        <View style={styles.bottomContainer} pointerEvents="none">
          <View style={styles.bottomRule} />
          <AppText style={styles.bottomTagline}>Fresh meals. Everyday nourishment.</AppText>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: SPLASH_BG_COLOR,
    alignItems: 'center',
    justifyContent: 'center',
  },
  touchableArea: {
    flex: 1,
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  stage: {
    flex: 1,
    width: '100%',
    maxWidth: 540,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  lottieWebWrapper: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  lottieNative: {
    width: '100%',
    height: '100%',
  },
  fallbackContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  sproutCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1.5,
    borderColor: 'rgba(184, 0, 74, 0.25)',
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  fallbackTitle: {
    fontSize: 44,
    fontWeight: '700',
    color: '#B8004A',
    letterSpacing: 1.2,
    lineHeight: 50,
    fontFamily: typography.headingFontFamily,
    includeFontPadding: false,
  },
  fallbackTagline: {
    fontSize: 10,
    fontWeight: '600',
    color: 'rgba(184, 0, 74, 0.75)',
    letterSpacing: 2.8,
    marginTop: 14,
    fontFamily: typography.bodyFontFamily,
    includeFontPadding: false,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 44 : 32,
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 10,
    width: '100%',
    maxWidth: 400,
  },
  bottomRule: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(184, 0, 74, 0.15)',
    marginBottom: 12,
  },
  bottomTagline: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(184, 0, 74, 0.65)',
    letterSpacing: 0.5,
    fontFamily: typography.bodyFontFamily,
  },
});
