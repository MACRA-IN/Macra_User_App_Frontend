/**
 * RealMapView Component (Zepto-style High Precision Google Maps View)
 *
 * Features:
 * 1. Fixed central pin with animated spring lift & drop on map drag
 * 2. High-precision zoom (default 18.5, range 18-20) for building footprints and gates
 * 3. Authentic Google Maps roadmap tiles with building layouts
 * 4. Zepto-style floating delivery tooltip over the pin
 * 5. Device GPS blue dot with live accuracy radius circle
 * 6. Semi-transparent delivery zone polygons overlay
 * 7. 60fps gesture handling with zero infinite re-render feedback loops
 */

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import ENV from '../../config/env';
import { View, StyleSheet, Platform, Animated } from 'react-native';
import colors from '../../theme/colors';
import MapPinOverlay from '../map/MapPinOverlay';
import { sameCoord } from '../../utils/mapGeo';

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
  latitude = ENV.defaultMapCenter.latitude,
  longitude = ENV.defaultMapCenter.longitude,
  zoom = 18.5,
  userGps = null,
  zones = [],
  onLocationChange,
  onDragStateChange,
  style,
  interactive = true,
  onRecenterGps,
  isResolving = false,
  tooltipTitle = 'Order will be delivered here',
  tooltipSubtitle = 'Place the pin at your exact location',
}) {
  const webViewRef = useRef(null);
  const iframeRef = useRef(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  // Last centre the map itself reported: a prop change equal to it is an echo, not a move to make.
  const lastMapCenterRef = useRef({ latitude, longitude });
  // Lock initial center so Web iframe srcDoc does not remount on every coordinate update.
  const [initialCoords] = useState(() => ({ latitude, longitude, zoom }));

  // Pin Lift & Drop Spring Animation
  const pinLiftAnim = useRef(new Animated.Value(0)).current; // 0 = dropped, 1 = lifted

  const handleDragStart = useCallback(() => {
    onDragStateChange?.(true);
    Animated.spring(pinLiftAnim, {
      toValue: 1,
      friction: 6,
      tension: 90,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [onDragStateChange, pinLiftAnim]);

  const handleDragEnd = useCallback(
    (newLat, newLng) => {
      onDragStateChange?.(false);
      Animated.spring(pinLiftAnim, {
        toValue: 0,
        friction: 5,
        tension: 80,
        useNativeDriver: Platform.OS !== 'web',
      }).start();

      if (onLocationChange && Number.isFinite(Number(newLat)) && Number.isFinite(Number(newLng))) {
        const next = { latitude: Number(newLat), longitude: Number(newLng) };
        // Leaflet also reports programmatic moves; an unchanged centre is not a new pin position.
        if (sameCoord(next, lastMapCenterRef.current)) return;
        lastMapCenterRef.current = next;
        onLocationChange(next.latitude, next.longitude);
      }
    },
    [onDragStateChange, onLocationChange, pinLiftAnim]
  );

  // Google Maps Leaflet Embed Template (mounted once using initialCoords)
  const googleMapHtml = useMemo(
    () => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css" />
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body, #map { width: 100%; height: 100%; background: #E8ECEF; overflow: hidden; }
    .leaflet-control-attribution { display: none !important; }
    .leaflet-control-zoom { display: none !important; }

    /* GPS Blue Dot Pulse Animation */
    .gps-marker-wrap {
      position: relative;
      width: 24px;
      height: 24px;
    }
    .gps-pulse {
      position: absolute;
      top: -6px;
      left: -6px;
      width: 36px;
      height: 36px;
      border-radius: 18px;
      background: rgba(66, 133, 244, 0.35);
      animation: pulse 2s infinite ease-out;
    }
    .gps-dot {
      position: absolute;
      top: 3px;
      left: 3px;
      width: 18px;
      height: 18px;
      border-radius: 9px;
      background: #4285F4;
      border: 3px solid #FFFFFF;
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    }
    @keyframes pulse {
      0% { transform: scale(0.6); opacity: 1; }
      100% { transform: scale(1.6); opacity: 0; }
    }

    /* Google Branding Watermark */
    .g-brand-badge {
      position: absolute;
      left: 12px;
      bottom: 8px;
      z-index: 1000;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 15px;
      font-weight: 700;
      letter-spacing: -0.4px;
      pointer-events: none;
      user-select: none;
      background: rgba(255, 255, 255, 0.94);
      padding: 3px 8px;
      border-radius: 4px;
      box-shadow: 0 1px 4px rgba(0,0,0,0.18);
      display: flex;
      align-items: center;
    }
    .g-blue { color: #4285F4; }
    .g-red { color: #EA4335; }
    .g-yellow { color: #FBBC05; }
    .g-green { color: #34A853; }

    .g-legal-badge {
      position: absolute;
      right: 8px;
      bottom: 6px;
      z-index: 1000;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 10px;
      color: rgba(60, 64, 67, 0.9);
      background: rgba(255, 255, 255, 0.85);
      padding: 2px 6px;
      border-radius: 3px;
      pointer-events: none;
      user-select: none;
      box-shadow: 0 1px 3px rgba(0,0,0,0.12);
    }
  </style>
</head>
<body>
  <div id="map"></div>

  <div class="g-brand-badge">
    <span class="g-blue">G</span><span class="g-red">o</span><span class="g-yellow">o</span><span class="g-blue">g</span><span class="g-green">l</span><span class="g-red">e</span>
    <span style="font-size: 10px; font-weight: 500; color: #5F6368; margin-left: 5px;">Maps</span>
  </div>
  <div class="g-legal-badge">
    Map data &copy;2026 Google
  </div>

  <script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
  <script>
    var map = L.map('map', {
      center: [${initialCoords.latitude}, ${initialCoords.longitude}],
      zoom: ${initialCoords.zoom},
      minZoom: 14,
      maxZoom: 20,
      zoomControl: false,
      attributionControl: false,
      dragging: ${interactive},
      touchZoom: ${interactive},
      scrollWheelZoom: ${interactive},
      doubleClickZoom: ${interactive}
    });

    // High resolution Google Maps roadmap tiles
    L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      subdomains: ['0', '1', '2', '3'],
      keepBuffer: 4,
      updateWhenIdle: true,
      updateWhenZooming: false
    }).addTo(map);

    // Draw active delivery zone polygons
    var activeZones = ${JSON.stringify(zones || [])};
    activeZones.forEach(function(zone) {
      if (zone.polygonCoordinates && zone.polygonCoordinates.length >= 3) {
        // Leaflet expects [lat, lng] pairs (GeoJSON has [lng, lat])
        var latLngs = zone.polygonCoordinates.map(function(c) {
          return [c[1], c[0]];
        });
        L.polygon(latLngs, {
          color: '#B8004A',
          weight: 2,
          fillColor: '#FF2B85',
          fillOpacity: 0.08,
          dashArray: '5, 5'
        }).addTo(map);
      }
    });

    // GPS blue dot marker and accuracy circle
    var gpsMarker = null;
    var gpsCircle = null;

    function renderGps(lat, lng, acc) {
      if (gpsMarker) map.removeLayer(gpsMarker);
      if (gpsCircle) map.removeLayer(gpsCircle);

      gpsCircle = L.circle([lat, lng], {
        radius: acc || 25,
        color: '#4285F4',
        fillColor: '#4285F4',
        fillOpacity: 0.12,
        weight: 1.5
      }).addTo(map);

      var dotIcon = L.divIcon({
        className: 'custom-gps-icon',
        html: '<div class="gps-marker-wrap"><div class="gps-pulse"></div><div class="gps-dot"></div></div>',
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });
      gpsMarker = L.marker([lat, lng], { icon: dotIcon }).addTo(map);
    }

    ${userGps ? `renderGps(${userGps.latitude}, ${userGps.longitude}, ${userGps.accuracyMeters || 20});` : ''}

    // Drag / Pan Detection for Zepto-style pin lift & drop (Mobile WebView + Web iframe)
    function postMapEvent(payload) {
      var msg = Object.assign({ source: 'macra-real-map' }, payload);
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify(msg));
      } else if (window.parent && window.parent !== window) {
        window.parent.postMessage(msg, '*');
      }
    }

    map.on('movestart', function() {
      postMapEvent({ type: 'dragStart' });
    });

    map.on('moveend', function() {
      var center = map.getCenter();
      postMapEvent({
        type: 'dragEnd',
        latitude: center.lat,
        longitude: center.lng
      });
    });

    // Tap to center
    map.on('click', function(e) {
      map.panTo(e.latlng, { animate: true, duration: 0.4 });
    });

    window.updateCenter = function(lat, lng, newZoom) {
      var targetZoom = newZoom || map.getZoom() || ${initialCoords.zoom};
      var cur = map.getCenter();
      if (Math.abs(cur.lat - lat) < 0.00001 && Math.abs(cur.lng - lng) < 0.00001) return;
      map.setView([lat, lng], targetZoom, { animate: true, duration: 0.5 });
    };

    window.updateGps = function(lat, lng, acc) {
      renderGps(lat, lng, acc);
    };

    window.addEventListener('message', function(e) {
      var d = e && e.data;
      if (!d || typeof d !== 'object') return;
      if (d.type === 'UPDATE_CENTER' && Number.isFinite(Number(d.latitude)) && Number.isFinite(Number(d.longitude))) {
        window.updateCenter(Number(d.latitude), Number(d.longitude), d.zoom);
      } else if (d.type === 'UPDATE_GPS' && Number.isFinite(Number(d.latitude)) && Number.isFinite(Number(d.longitude))) {
        window.updateGps(Number(d.latitude), Number(d.longitude), d.accuracyMeters);
      }
    });
  </script>
</body>
</html>
  `,
    [initialCoords.latitude, initialCoords.longitude, initialCoords.zoom, interactive]
  );

  // External coordinate updates (e.g. search select or GPS recenter)
  useEffect(() => {
    if (sameCoord({ latitude, longitude }, lastMapCenterRef.current)) return;
    lastMapCenterRef.current = { latitude: Number(latitude), longitude: Number(longitude) };
    if (Platform.OS === 'web') {
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          { type: 'UPDATE_CENTER', latitude, longitude, zoom },
          '*'
        );
      }
    } else if (webViewRef.current && NativeWebView) {
      webViewRef.current.injectJavaScript(`
        if (window.updateCenter) {
          window.updateCenter(${latitude}, ${longitude}, ${zoom});
        }
        true;
      `);
    }
  }, [latitude, longitude, zoom]);

  // External GPS location updates
  useEffect(() => {
    if (!userGps) return;
    if (Platform.OS === 'web') {
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          {
            type: 'UPDATE_GPS',
            latitude: userGps.latitude,
            longitude: userGps.longitude,
            accuracyMeters: userGps.accuracyMeters || 20,
          },
          '*'
        );
      }
    } else if (webViewRef.current && NativeWebView) {
      webViewRef.current.injectJavaScript(`
        if (window.updateGps) {
          window.updateGps(${userGps.latitude}, ${userGps.longitude}, ${userGps.accuracyMeters || 20});
        }
        true;
      `);
    }
  }, [userGps]);

  // Listen to Leaflet drag/pan messages from the Web iframe
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const onMessage = (event) => {
      const data = event?.data;
      if (!data || data.source !== 'macra-real-map') return;
      if (data.type === 'dragStart') {
        handleDragStart();
      } else if (data.type === 'dragEnd') {
        handleDragEnd(data.latitude, data.longitude);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [handleDragStart, handleDragEnd]);

  const handleMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'dragStart') {
        handleDragStart();
      } else if (data.type === 'dragEnd') {
        handleDragEnd(data.latitude, data.longitude);
      }
    } catch (_) {}
  };

  return (
    <View style={[styles.container, style]}>
      {/* Real Google Maps Canvas */}
      {Platform.OS === 'web' ? (
        <iframe
          ref={iframeRef}
          title="Google Maps Delivery Spot"
          srcDoc={googleMapHtml}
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
          source={{ html: googleMapHtml }}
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

      <MapPinOverlay
        pinLiftAnim={pinLiftAnim}
        latitude={latitude}
        longitude={longitude}
        tooltipTitle={tooltipTitle}
        tooltipSubtitle={tooltipSubtitle}
        onRecenterGps={onRecenterGps}
        isResolving={isResolving}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    position: 'relative',
    backgroundColor: '#E8ECEF',
    overflow: 'hidden',
  },
  webView: {
    flex: 1,
    backgroundColor: '#E8ECEF',
  },
  fallbackTile: {
    flex: 1,
    backgroundColor: '#E2E8F0',
  },
});
