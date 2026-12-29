/**
 * LottieBanner Component
 * Renders the official Macra Lottie vector animations seamlessly across Web & Mobile:
 * - Web: Bodymovin / lottie-web SVG renderer
 * - Mobile (iOS/Android Expo Go & Native): Bodymovin SVG inside a non-interactive transparent
 *   WebView (100% Chrome-identical support for Figma precomps, effects & embedded assets), with
 *   automatic native lottie-react-native fallback if offline.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, Platform, ActivityIndicator, Image } from 'react-native';
import { isReducedMotion } from '../../theme/motion';
import { LOTTIE_SOURCES, useLottieSource } from './lottieSources';
import { LOTTIE_SVG_PLAYER_SCRIPT } from './lottieSvgScript';

const DEFAULT_LOTTIE_DATA = LOTTIE_SOURCES.yourHealth;
const SAFE_PLAYER_SCRIPT = LOTTIE_SVG_PLAYER_SCRIPT.replace(/<\/script/gi, '<\\/script');

let NativeLottieView = null;
let NativeWebView = null;
if (Platform.OS !== 'web') {
  try {
    const pkg = require('lottie-react-native');
    NativeLottieView = pkg.default || pkg;
  } catch {
    NativeLottieView = null;
  }
  try {
    const wv = require('react-native-webview');
    NativeWebView = wv.WebView || wv.default;
  } catch {
    NativeWebView = null;
  }
}

function buildMobileLottieHtml(animationData, { loop, autoPlay }) {
  const safeJson = JSON.stringify(animationData).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/>
<style>
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: transparent; }
  #lottie { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
  #lottie svg { width: 100% !important; height: 100% !important; display: block; }
</style>
<script>${SAFE_PLAYER_SCRIPT}</script>
</head>
<body>
<div id="lottie"></div>
<script>
(function(){
  try {
    if (!window.lottie) {
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage('ERR');
      return;
    }
    var data = ${safeJson};
    var anim = window.lottie.loadAnimation({
      container: document.getElementById('lottie'),
      renderer: 'svg',
      loop: ${loop ? 'true' : 'false'},
      autoplay: ${autoPlay ? 'true' : 'false'},
      animationData: data,
      rendererSettings: {
        preserveAspectRatio: 'xMidYMid slice',
        clearCanvas: true,
        progressiveLoad: true,
        hideOnTransparent: true
      }
    });
    anim.addEventListener('DOMLoaded', function() {
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage('READY');
    });
    anim.addEventListener('data_failed', function() {
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage('ERR');
    });
    ${autoPlay ? '' : 'if (anim.goToAndStop) anim.goToAndStop(0, true);'}
  } catch (e) {
    window.ReactNativeWebView && window.ReactNativeWebView.postMessage('ERR');
  }
})();
</script>
</body>
</html>`;
}

export default function LottieBanner({
  animationData = DEFAULT_LOTTIE_DATA,
  loop = true,
  autoPlay = true,
  resizeMode = 'cover',
  style,
  contentStyle,
  accessibilityLabel = 'Macra promotional animation',
}) {
  // On iOS Expo Go, the 1.4 MB Figma Lottie JSONs crash lottie-ios / cause OOM reload loops.
  // Skip loading them entirely on iOS and render the crisp food-hero.jpg poster instead.
  const isIos = Platform.OS === 'ios';
  const resolvedData = useLottieSource(isIos ? null : (animationData || DEFAULT_LOTTIE_DATA));
  const containerRef = useRef(null);
  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [webFailed, setWebFailed] = useState(false);
  const reducedMotion = isReducedMotion();

  useEffect(() => {
    setIsReady(false);
    setHasError(false);
    setWebFailed(false);
  }, [animationData]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined') {
      return undefined;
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
      } catch {
        if (isMounted) setHasError(true);
      }
    };

    if (window.lottie) {
      playLottie();
    } else {
      try {
        const scriptId = 'macra-lottie-svg-player';
        if (!document.getElementById(scriptId)) {
          const script = document.createElement('script');
          script.id = scriptId;
          script.textContent = LOTTIE_SVG_PLAYER_SCRIPT;
          document.head.appendChild(script);
        }
      } catch {
        // Ignore DOM append error; fallback below will handle missing window.lottie
      }
      if (window.lottie) {
        playLottie();
      } else {
        setHasError(true);
      }
    }

    return () => {
      isMounted = false;
      if (animInstance && typeof animInstance.destroy === 'function') {
        animInstance.destroy();
      }
    };
  }, [resolvedData, loop, autoPlay, reducedMotion]);

  const mobileHtml = useMemo(() => {
    if (Platform.OS !== 'android' || !hasError || !resolvedData) return null;
    return buildMobileLottieHtml(resolvedData, { loop, autoPlay });
  }, [hasError, resolvedData, loop, autoPlay]);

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
              {
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              },
            ]}
          />
          {(!isReady || hasError) && <View style={styles.loadingSurface} />}
        </>
      ) : !isIos && NativeLottieView && resolvedData && !hasError ? (
        <NativeLottieView
          source={resolvedData}
          autoPlay={!reducedMotion && autoPlay}
          loop={loop}
          resizeMode={resizeMode}
          renderMode="AUTOMATIC"
          cacheComposition
          style={[styles.full, contentStyle]}
          onAnimationFailure={(err) => {
            if (typeof __DEV__ !== 'undefined' && __DEV__) {
              console.warn('[LottieBanner] NativeLottieView failed:', err);
            }
            setHasError(true);
          }}
          accessibilityLabel={accessibilityLabel}
        />
      ) : Platform.OS === 'android' && NativeWebView && mobileHtml && !webFailed ? (
        <NativeWebView
          source={{ html: mobileHtml }}
          style={[styles.nativeWebView, contentStyle]}
          originWhitelist={['*']}
          scrollEnabled={false}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          bounces={false}
          androidLayerType="hardware"
          javaScriptEnabled
          onMessage={(e) => {
            if (e?.nativeEvent?.data === 'ERR') setWebFailed(true);
          }}
          onError={() => setWebFailed(true)}
          pointerEvents="none"
        />
      ) : (
        <Image
          source={require('../../../assets/food-hero.jpg')}
          style={[styles.full, contentStyle]}
          resizeMode="cover"
          accessibilityLabel={accessibilityLabel}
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
  nativeWebView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingSurface: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
});

