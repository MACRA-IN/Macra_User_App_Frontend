/**
 * Splash Screen (Root Entry & Brand Landing)
 * Official Macra Lottie Splash Animation ("macra-splash-lottie.json" / "Macra splash.json").
 * 
 * Visual Architecture:
 * - Full-fidelity vector animation rendering via Bodymovin/lottie-web (Web) and LottieView (Native)
 * - Seamless pastel petal & neon pink brand canvas (#FDE8F2 base matching the Lottie gradient)
 * - Perfectly anchored wave crests: Waves reach all the way down to the bottom footer rule
 *   using xMidYMax slice geometry, eliminating awkward gaps and mid-screen cutoff lines.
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, AppIcon } from '../components';
import { typography } from '../theme';
import { isReducedMotion, animeEasings } from '../theme/motion';
import useCustomerStore from '../store/useCustomerStore';
import useLocationStore from '../store/useLocationStore';
import { markSplashSeen } from '../services/session/splashState';
import { fontStyle } from '../theme/typography';

let SPLASH_LOTTIE_DATA = null;
try {
  SPLASH_LOTTIE_DATA = require('../../assets/macra-splash-lottie.json');
} catch {
  SPLASH_LOTTIE_DATA = null;
}
const SPLASH_BG_COLOR = '#FFFBFC'; // Base tone matching "Macra Splash · Responsive Master" background

// Resolve native LottieView dynamically at module load
let NativeLottieView = null;
if (Platform.OS !== 'web') {
  try {
    const pkg = require('lottie-react-native');
    NativeLottieView = pkg.default || pkg;
  } catch (e) {
    NativeLottieView = null;
  }
}

export default function SplashScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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

  // Navigation transition helper with idempotent single-fire guard
  const hasNavigatedRef = useRef(false);
  const completionTimerRef = useRef(null);
  const safetyTimerRef = useRef(null);
  const navigateNext = useRef(() => {});
  const scheduleCompleteTransition = useRef((holdMs = 350) => {});

  scheduleCompleteTransition.current = (holdMs = 350) => {
    if (hasNavigatedRef.current || completionTimerRef.current) return;
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    completionTimerRef.current = setTimeout(() => {
      completionTimerRef.current = null;
      navigateNext.current();
    }, holdMs);
  };

  navigateNext.current = () => {
    if (hasNavigatedRef.current) return;
    hasNavigatedRef.current = true;
    if (completionTimerRef.current) {
      clearTimeout(completionTimerRef.current);
      completionTimerRef.current = null;
    }
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }

    markSplashSeen();

    Animated.timing(exitOpacityAnim, {
      toValue: 0,
      duration: 350,
      easing: animeEasings.outExpo,
      useNativeDriver: Platform.OS !== 'web',
    }).start(async () => {
      // Wait (briefly) for the saved session so a signed-in customer is not sent to login.
      const customerStore = useCustomerStore.getState();
      if (!customerStore.sessionRestored) {
        try {
          await Promise.race([
            customerStore.restoreSession(),
            new Promise((resolve) => setTimeout(resolve, 3000)),
          ]);
        } catch (_) {}
      }
      const { isAuthenticated: signedIn, customer } = useCustomerStore.getState();
      const isGuestNow = Boolean(customer?.isGuest);
      const rawName = String(customer?.name || customer?.displayName || '').trim().toLowerCase();
      const needsProfile = signedIn && !isGuestNow && (!rawName || ['macra customer', 'member', 'customer', 'guest diner'].includes(rawName));
      try {
        const locationState = useLocationStore.getState();
        const isPermissionGranted =
          locationState.permissionStatus === 'granted' || locationState.hasCompletedGate;

        if (needsProfile) {
          // User closed the app before finishing Create Account: clear the incomplete session and start from /login.
          try {
            await customerStore.logout();
          } catch (_) {
            customerStore.setCustomer(null);
          }
          router.replace('/login');
        } else if (isPermissionGranted) {
          if (signedIn || isGuestNow) {
            router.replace('/home');
          } else {
            router.replace('/login');
          }
        } else {
          // First launch: enforce Location Gate before any app content
          router.replace('/location-gate');
        }
      } catch (err) {
        try {
          router.replace('/home');
        } catch (_) {}
      }
    });
  };

  // Mount & Web Lottie loader
  useEffect(() => {
    let isMounted = true;
    let animInstance = null;

    // Check location permission state on startup silently
    useLocationStore
      .getState()
      .checkStartupPermission()
      .then((res) => {
        if (res?.isGranted) {
          useLocationStore.getState().startBackgroundAcquisition();
        }
      })
      .catch(() => {});

    // Graceful fallback fade-in with Anime.js outExpo
    Animated.timing(fallbackFadeAnim, {
      toValue: 1,
      duration: 500,
      easing: animeEasings.outExpo,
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
            loop: false,
            autoplay: !reducedMotion,
            animationData: SPLASH_LOTTIE_DATA,
            rendererSettings: {
              preserveAspectRatio: 'xMidYMax slice',
              clearCanvas: true,
              progressiveLoad: true,
              hideOnTransparent: false,
            },
          });

          animInstance.addEventListener('DOMLoaded', () => {
            if (isMounted) {
              setIsLottieReady(true);
              const svgEl = lottieContainerRef.current?.querySelector('svg');
              if (svgEl) {
                svgEl.setAttribute('preserveAspectRatio', 'xMidYMax slice');
                svgEl.style.width = '100%';
                svgEl.style.height = '100%';
                svgEl.style.display = 'block';
              }
              if (reducedMotion) {
                scheduleCompleteTransition.current(1500);
              }
            }
          });

          animInstance.addEventListener('complete', () => {
            if (isMounted) {
              scheduleCompleteTransition.current(350);
            }
          });

          animInstance.addEventListener('data_failed', () => {
            if (isMounted) {
              setHasLottieError(true);
              scheduleCompleteTransition.current(1000);
            }
          });
        } catch (err) {
          if (isMounted) {
            setHasLottieError(true);
            scheduleCompleteTransition.current(1000);
          }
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

    // Primary transition is driven by Lottie completion (`complete` on web, `onAnimationFinish` on native).
    // Fallback timers only run when reduced motion is enabled, native Lottie is unavailable, or loading stalls.
    if (Platform.OS !== 'web' && !NativeLottieView) {
      scheduleCompleteTransition.current(1200);
    } else if (reducedMotion && Platform.OS !== 'web') {
      scheduleCompleteTransition.current(1500);
    } else {
      safetyTimerRef.current = setTimeout(() => {
        if (isMounted) {
          navigateNext.current();
        }
      }, 12000);
    }

    return () => {
      isMounted = false;
      if (completionTimerRef.current) {
        clearTimeout(completionTimerRef.current);
        completionTimerRef.current = null;
      }
      if (safetyTimerRef.current) {
        clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = null;
      }
      if (animInstance && typeof animInstance.destroy === 'function') {
        try {
          animInstance.destroy();
        } catch (_) {}
      }
    };
  }, [reducedMotion]);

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
        {/* Main Stage: fills viewport down to the footer, anchoring waves to the bottom rule */}
        <View style={styles.stage}>
          {Platform.OS === 'web' ? (
            <View
              ref={lottieContainerRef}
              style={styles.lottieWebWrapper}
            />
          ) : NativeLottieView && SPLASH_LOTTIE_DATA ? (
            <NativeLottieView
              source={SPLASH_LOTTIE_DATA}
              autoPlay={!reducedMotion}
              loop={false}
              onAnimationFinish={(isCancelled) => {
                if (!isCancelled) {
                  scheduleCompleteTransition.current(350);
                }
              }}
              onAnimationFailure={() => {
                setHasLottieError(true);
                scheduleCompleteTransition.current(1000);
              }}
              style={styles.lottieNative}
              resizeMode="cover"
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

        {/* Footer Container: pinned cleanly to the bottom footer area */}
        <View
          style={[
            styles.footerContainer,
            {
              paddingBottom:
                insets.bottom > 0
                  ? Math.max(insets.bottom - 12, 12)
                  : Platform.OS === 'ios'
                    ? 16
                    : 12,
            },
          ]}
          pointerEvents="none"
        >
          <View style={styles.footerRule} />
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
    justifyContent: 'space-between',
    position: 'relative',
    flexDirection: 'column',
  },
  stage: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
    overflow: 'hidden',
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
    marginBottom: 48,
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
    fontSize: 44, // typography-allow
    fontWeight: '700', // typography-allow
    color: '#B8004A',
    letterSpacing: 1.2, // typography-allow
    lineHeight: 50, // typography-allow
    fontFamily: typography.headingFontFamily, // typography-allow
    includeFontPadding: false,
  },
  fallbackTagline: {
    ...fontStyle('micro', 600),
    color: 'rgba(184, 0, 74, 0.75)',
    marginTop: 14,
    includeFontPadding: false,
  },
  footerContainer: {
    width: '100%',
    maxWidth: 480,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 0,
    paddingBottom: Platform.OS === 'ios' ? 16 : 12,
    zIndex: 10,
    backgroundColor: SPLASH_BG_COLOR,
  },
  footerRule: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(184, 0, 74, 0.15)',
    marginBottom: 8,
  },
  bottomTagline: {
    ...fontStyle('caption', 500),
    color: 'rgba(184, 0, 74, 0.65)',
  },
});
