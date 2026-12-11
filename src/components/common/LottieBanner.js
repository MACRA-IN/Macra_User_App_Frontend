/**
 * LottieBanner Component
 * Renders the official "Macra - Your healthy start" Lottie vector animation
 * as a high-impact, looping dynamic banner replacing the static promo banner.
 * 
 * Supports:
 * - Web SVG Lottie rendering via Bodymovin/lottie-web
 * - Native LottieView if available
 * - Responsive auto-scaling with preserveAspectRatio
 * - Reduced-motion accessibility handling
 * - Zero crash resilience in SSR/Node testing environments
 */

import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Platform, Image } from 'react-native';
import { radius } from '../../theme';
import { isReducedMotion } from '../../theme/motion';

import { LOTTIE_SOURCES, useLottieSource } from './lottieSources';

// Loaded on demand (see lottieSources.js); the poster shows until the animation is ready.
const DEFAULT_LOTTIE_DATA = LOTTIE_SOURCES.yourHealth;
const DEFAULT_FALLBACK_POSTER = require('../../../assets/promo_banner_50off.jpg');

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

export default function LottieBanner({
  animationData = DEFAULT_LOTTIE_DATA,
  fallbackSource = DEFAULT_FALLBACK_POSTER,
  loop = true,
  autoPlay = true,
  resizeMode = 'cover',
  style,
  contentStyle,
  accessibilityLabel = 'Macra promotional animation',
}) {
  const resolvedData = useLottieSource(animationData || DEFAULT_LOTTIE_DATA);
  const containerRef = useRef(null);
  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);
  const reducedMotion = isReducedMotion();

  useEffect(() => {
    // Only execute DOM logic in browser web environments
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    let animInstance = null;
    let isMounted = true;

    const playLottie = () => {
      if (!isMounted || !containerRef.current || !window.lottie || !resolvedData) return;
      try {
        if (containerRef.current.innerHTML) {
          containerRef.current.innerHTML = '';
        }

        animInstance = window.lottie.loadAnimation({
          container: containerRef.current,
          renderer: 'svg',
          loop: reducedMotion ? false : loop,
          autoplay: reducedMotion ? false : autoPlay,
          animationData: resolvedData,
          rendererSettings: {
            preserveAspectRatio: 'xMidYMid meet',
            clearCanvas: true,
            progressiveLoad: true,
            hideOnTransparent: true,
          },
        });

        animInstance.addEventListener('DOMLoaded', () => {
          if (isMounted) setIsReady(true);
        });

        animInstance.addEventListener('data_failed', () => {
          if (isMounted) setHasError(true);
        });

        if (reducedMotion && animInstance.goToAndStop) {
          animInstance.goToAndStop(0, true);
        }
      } catch (err) {
        if (isMounted) setHasError(true);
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

      return () => {
        isMounted = false;
        script.removeEventListener('load', handleScriptLoad);
        if (animInstance && typeof animInstance.destroy === 'function') {
          animInstance.destroy();
        }
      };
    }

    return () => {
      isMounted = false;
      if (animInstance && typeof animInstance.destroy === 'function') {
        animInstance.destroy();
      }
    };
  }, [resolvedData, loop, autoPlay, reducedMotion]);

  return (
    <View
      style={[styles.wrapper, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      {Platform.OS === 'web' ? (
        <>
          <View
            ref={containerRef}
            pointerEvents="none"
            style={[
              styles.webPlayer,
              contentStyle,
              Platform.OS === 'web' && {
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              },
            ]}
          />
          {(!isReady || hasError) && (
            <Image
              source={fallbackSource}
              style={[StyleSheet.absoluteFillObject, styles.fallbackImage]}
              resizeMode="cover"
            />
          )}
        </>
      ) : NativeLottieView && resolvedData ? (
        <NativeLottieView
          source={resolvedData}
          autoPlay={!reducedMotion && autoPlay}
          loop={!reducedMotion && loop}
          style={[styles.full, contentStyle]}
          resizeMode={resizeMode}
        />
      ) : (
        <Image
          source={fallbackSource}
          style={[styles.full, styles.fallbackImage, contentStyle]}
          resizeMode="cover"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    height: '100%',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  webPlayer: {
    width: '100%',
    height: '100%',
  },
  full: {
    width: '100%',
    height: '100%',
  },
  fallbackImage: {
    width: '100%',
    height: '100%',
  },
});

