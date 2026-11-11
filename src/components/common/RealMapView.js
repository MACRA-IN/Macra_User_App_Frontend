/**
 * RealMapView Component
 * Real-time interactive map with live OpenStreetMap/Carto tiles for iOS, Android, and Web.
 * Renders real geographic street layouts, building footprints, and landmarks at actual coordinates.
 * Supports smooth touch gestures (pan, pinch-to-zoom, tap to relocate) with zero API keys required.
 */

import React, { useRef, useEffect, useState } from 'react';
import { View, StyleSheet, Platform, Pressable, ActivityIndicator } from 'react-native';
import colors from '../../theme/colors';
import AppIcon from './AppIcon';
import AppText from './AppText';

let NativeWebView = null;
if (Platform.OS !== 'web') {
  try {
    const pkg = require('react-native-webview');
    NativeWebView = pkg.default || pkg.WebView || pkg;
  } catch (e) {
    NativeWebView = null;
  }
}

export default function RealMapView({
  latitude = 17.4483,
  longitude = 78.3915,
  zoom = 16,
  onLocationChange,
  style,
  interactive = true,
  onRecenterGps,
  isResolving = false,
}) {
  const webViewRef = useRef(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Generate Leaflet Map HTML centered at real GPS coordinates
  const leafletHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body, #map { width: 100%; height: 100%; background: #F2F4F7; }
    .leaflet-control-attribution { display: none !important; }
    .leaflet-control-zoom { display: none !important; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var map = L.map('map', {
      center: [${latitude}, ${longitude}],
      zoom: ${zoom},
      zoomControl: false,
      attributionControl: false,
      dragging: ${interactive},
      touchZoom: ${interactive},
      scrollWheelZoom: ${interactive},
      doubleClickZoom: ${interactive}
    });

    // High performance CartoDB Voyager street tiles with crisp labels
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      maxZoom: 19,
      subdomains: 'abcd'
    }).addTo(map);

    // Send coordinates on pan/drag end
    map.on('moveend', function() {
      var center = map.getCenter();
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'centerChange',
          latitude: center.lat,
          longitude: center.lng
        }));
      }
    });

    // Tap to recenter
    map.on('click', function(e) {
      map.panTo(e.latlng);
    });

    window.updateCenter = function(lat, lng) {
      map.panTo([lat, lng], { animate: true, duration: 0.8 });
    };
  </script>
</body>
</html>
  `;

  // Update map center when props change from outside
  useEffect(() => {
    if (webViewRef.current && NativeWebView) {
      webViewRef.current.injectJavaScript(`
        if (window.updateCenter) {
          window.updateCenter(${latitude}, ${longitude});
        }
        true;
      `);
    }
  }, [latitude, longitude]);

  const handleMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'centerChange' && onLocationChange) {
        onLocationChange(data.latitude, data.longitude);
      }
    } catch (_) {}
  };

  return (
    <View style={[styles.container, style]}>
      {/* Real Map Canvas */}
      {Platform.OS === 'web' ? (
        <iframe
          title="Delivery Map"
          srcDoc={leafletHtml}
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
          }}
        />
      ) : NativeWebView ? (
        <NativeWebView
          ref={webViewRef}
          originWhitelist={['*']}
          source={{ html: leafletHtml }}
          onMessage={handleMessage}
          onLoadEnd={() => setMapLoaded(true)}
          style={styles.webView}
          scrollEnabled={false}
          bounces={false}
          javaScriptEnabled={true}
          domStorageEnabled={true}
        />
      ) : (
        <View style={styles.fallbackTile} />
      )}

      {/* Floating Center Pin & Pulse Ripple (Stationary at screen center while map moves below) */}
      <View style={styles.centerPinAnchor} pointerEvents="none">
        <View style={styles.pulseRing} />
        <View style={styles.pinShadow} />
        <View style={styles.pinBody}>
          <View style={styles.pinInnerDot} />
        </View>
        <View style={styles.pinPoint} />
      </View>

      {/* Current Coordinates Badge */}
      <View style={styles.coordPill} pointerEvents="none">
        <AppIcon name="navigation" size={10} color="#FFFFFF" />
        <AppText variant="tiny" weight="bold" color="#FFFFFF" style={{ marginLeft: 4 }}>
          {latitude.toFixed(4)}° N, {longitude.toFixed(4)}° E
        </AppText>
      </View>

      {/* Floating Re-center to Live GPS Button */}
      {onRecenterGps && (
        <Pressable
          onPress={onRecenterGps}
          style={({ pressed }) => [
            styles.recenterGpsBtn,
            pressed && { transform: [{ scale: 0.94 }] },
          ]}
          hitSlop={8}
          accessibilityLabel="Re-center to my current GPS location"
        >
          <AppIcon name="navigation" size={18} color={colors.primary} />
        </Pressable>
      )}

      {/* Loading Overlay when resolving address */}
      {isResolving && (
        <View style={styles.resolvingBadge}>
          <ActivityIndicator size="small" color={colors.primary} />
          <AppText variant="tiny" weight="bold" color={colors.textPrimary} style={{ marginLeft: 6 }}>
            Updating address...
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    position: 'relative',
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  webView: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  fallbackTile: {
    flex: 1,
    backgroundColor: '#E2E8F0',
  },
  centerPinAnchor: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -16,
    marginTop: -36,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  pulseRing: {
    position: 'absolute',
    bottom: -6,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(184, 0, 74, 0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(184, 0, 74, 0.35)',
  },
  pinShadow: {
    position: 'absolute',
    bottom: 0,
    width: 14,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
  },
  pinBody: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  pinInnerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
  },
  pinPoint: {
    width: 3,
    height: 8,
    backgroundColor: colors.primary,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  coordPill: {
    position: 'absolute',
    top: 14,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(20, 20, 24, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
    zIndex: 12,
  },
  recenterGpsBtn: {
    position: 'absolute',
    bottom: 20,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 5,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    zIndex: 15,
  },
  resolvingBadge: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
    zIndex: 15,
  },
});

