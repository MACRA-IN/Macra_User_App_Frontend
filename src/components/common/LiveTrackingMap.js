import React, { useEffect, useMemo, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { colors } from '../../theme';
import AppIcon from './AppIcon';
import AppText from './AppText';

let NativeWebView = null;
if (Platform.OS !== 'web') {
  try {
    NativeWebView = require('react-native-webview').WebView;
  } catch {
    NativeWebView = null;
  }
}

function toValidCoord(coord) {
  if (!coord) return null;
  const lat = Number(coord.latitude ?? coord.lat);
  const lng = Number(coord.longitude ?? coord.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
    return null;
  }
  return { latitude: lat, longitude: lng };
}

function buildLeafletHtml(initialState) {
  const safeInitialJson = JSON.stringify(initialState).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map { width: 100%; height: 100%; background: #F3F4F6; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .leaflet-control-attribution { font-size: 9px !important; opacity: 0.7; }
    .macra-pin { display: flex; align-items: center; justify-content: center; border-radius: 999px; box-shadow: 0 3px 10px rgba(15, 23, 42, 0.22); }
    .macra-kitchen-pin {
      width: 30px; height: 30px; background: #FFFFFF; border: 2px solid #183029; color: #183029;
    }
    .macra-home-pin {
      width: 32px; height: 32px; background: #FFFFFF; border: 2.5px solid #FF2B85; color: #FF2B85;
    }
    .macra-home-pin.delivered {
      background: #FF2B85; border-color: #FFFFFF; color: #FFFFFF;
    }
    .macra-rider-wrap {
      position: relative; width: 38px; height: 38px; display: flex; align-items: center; justify-content: center;
    }
    .macra-rider-pulse {
      position: absolute; width: 38px; height: 38px; border-radius: 999px;
      background: rgba(255, 43, 133, 0.24);
      animation: macraPulse 1.8s ease-out infinite;
    }
    .macra-rider-core {
      position: relative; width: 28px; height: 28px; border-radius: 999px;
      background: #FF2B85; border: 2.5px solid #FFFFFF; color: #FFFFFF;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 12px rgba(255, 43, 133, 0.38);
    }
    @keyframes macraPulse {
      0% { transform: scale(0.7); opacity: 0.9; }
      100% { transform: scale(1.45); opacity: 0; }
    }
    .macra-tooltip {
      background: #183029 !important; color: #FFFFFF !important; border: none !important;
      border-radius: 6px !important; padding: 2px 7px !important; font-size: 10px !important;
      font-weight: 700 !important; box-shadow: 0 2px 6px rgba(0,0,0,0.18) !important;
    }
    .macra-tooltip:before { display: none !important; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    (function() {
      var initial = ${safeInitialJson};
      var centerLat = (initial.rider && initial.rider.latitude)
        || (initial.delivery && initial.delivery.latitude)
        || (initial.kitchen && initial.kitchen.latitude)
        || 17.448;
      var centerLng = (initial.rider && initial.rider.longitude)
        || (initial.delivery && initial.delivery.longitude)
        || (initial.kitchen && initial.kitchen.longitude)
        || 78.391;

      var map = L.map('map', {
        center: [centerLat, centerLng],
        zoom: 14,
        zoomControl: false,
        attributionControl: true
      });

      L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        subdomains: ['0', '1', '2', '3'],
        maxZoom: 20,
        attribution: 'Map data &copy; Google'
      }).addTo(map);

      var kitchenMarker = null;
      var deliveryMarker = null;
      var riderMarker = null;
      var completedLeg = null;
      var activeRoute = null;
      var hasFitInitial = false;
      var lastStageKey = null;
      var riderAnimFrame = null;

      function animateRiderTo(targetLatLng) {
        if (!riderMarker) return;
        var start = riderMarker.getLatLng();
        if (!start || (Math.abs(start.lat - targetLatLng[0]) < 1e-6 && Math.abs(start.lng - targetLatLng[1]) < 1e-6)) {
          return;
        }
        if (riderAnimFrame) cancelAnimationFrame(riderAnimFrame);
        var startedAt = performance.now();
        var duration = 550;
        function step(now) {
          var t = Math.min(1, (now - startedAt) / duration);
          var ease = 1 - Math.pow(1 - t, 3);
          var lat = start.lat + (targetLatLng[0] - start.lat) * ease;
          var lng = start.lng + (targetLatLng[1] - start.lng) * ease;
          riderMarker.setLatLng([lat, lng]);
          if (t < 1) {
            riderAnimFrame = requestAnimationFrame(step);
          } else {
            riderAnimFrame = null;
          }
        }
        riderAnimFrame = requestAnimationFrame(step);
      }

      function normalizeLatLngList(list) {
        if (!Array.isArray(list)) return [];
        var out = [];
        for (var i = 0; i < list.length; i++) {
          var p = list[i];
          if (p && typeof p.latitude === 'number' && typeof p.longitude === 'number') {
            out.push([p.latitude, p.longitude]);
          }
        }
        return out;
      }

      var kitchenSvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>';
      var homeSvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>';
      var checkSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
      var bikeSvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg>';

      function syncMap(state) {
        if (!state || typeof L === 'undefined') return;
        var points = [];

        function escapeHtml(str) {
          return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
          });
        }

        if (state.kitchen && typeof state.kitchen.latitude === 'number' && typeof state.kitchen.longitude === 'number') {
          var kLatLng = [state.kitchen.latitude, state.kitchen.longitude];
          points.push(kLatLng);
          if (!kitchenMarker) {
            kitchenMarker = L.marker(kLatLng, {
              icon: L.divIcon({
                className: '',
                html: '<div class="macra-pin macra-kitchen-pin">' + kitchenSvg + '</div>',
                iconSize: [30, 30],
                iconAnchor: [15, 15]
              })
            }).addTo(map);
            kitchenMarker.bindTooltip(escapeHtml(state.kitchenName || 'Kitchen'), {
              direction: 'top',
              offset: [0, -14],
              className: 'macra-tooltip'
            });
          } else {
            kitchenMarker.setLatLng(kLatLng);
          }
        }

        if (state.delivery && typeof state.delivery.latitude === 'number' && typeof state.delivery.longitude === 'number') {
          var dLatLng = [state.delivery.latitude, state.delivery.longitude];
          points.push(dLatLng);
          var deliveredClass = state.isDelivered ? 'macra-pin macra-home-pin delivered' : 'macra-pin macra-home-pin';
          var dIcon = L.divIcon({
            className: '',
            html: '<div class="' + deliveredClass + '">' + (state.isDelivered ? checkSvg : homeSvg) + '</div>',
            iconSize: [32, 32],
            iconAnchor: [16, 16]
          });
          if (!deliveryMarker) {
            deliveryMarker = L.marker(dLatLng, { icon: dIcon }).addTo(map);
            deliveryMarker.bindTooltip('Your Door', {
              direction: 'top',
              offset: [0, -16],
              className: 'macra-tooltip'
            });
          } else {
            deliveryMarker.setLatLng(dLatLng);
            deliveryMarker.setIcon(dIcon);
          }
        }

        if (!state.isDelivered && state.rider && typeof state.rider.latitude === 'number' && typeof state.rider.longitude === 'number') {
          var rLatLng = [state.rider.latitude, state.rider.longitude];
          points.push(rLatLng);
          if (!riderMarker) {
            riderMarker = L.marker(rLatLng, {
              zIndexOffset: 500,
              icon: L.divIcon({
                className: '',
                html: '<div class="macra-rider-wrap"><div class="macra-rider-pulse"></div><div class="macra-rider-core">' + bikeSvg + '</div></div>',
                iconSize: [38, 38],
                iconAnchor: [19, 19]
              })
            }).addTo(map);
            riderMarker.bindTooltip(escapeHtml(state.riderName || 'Rider'), {
              direction: 'top',
              offset: [0, -18],
              className: 'macra-tooltip'
            });
          } else {
            animateRiderTo(rLatLng);
          }
        } else if (riderMarker && state.isDelivered) {
          if (riderAnimFrame) { cancelAnimationFrame(riderAnimFrame); riderAnimFrame = null; }
          map.removeLayer(riderMarker);
          riderMarker = null;
        }

        if (completedLeg) { map.removeLayer(completedLeg); completedLeg = null; }
        if (activeRoute) { map.removeLayer(activeRoute); activeRoute = null; }

        // Render only genuine decoded road polylines; never substitute synthetic straight lines.
        var primaryLine = normalizeLatLngList(state.primaryRouteCoords);
        var secondaryLine = normalizeLatLngList(state.secondaryRouteCoords);

        if (!state.isDelivered && secondaryLine.length > 1) {
          completedLeg = L.polyline(secondaryLine, {
            color: '#94A3B8',
            weight: 3.5,
            dashArray: '6, 6',
            opacity: 0.78,
            lineJoin: 'round',
            lineCap: 'round'
          }).addTo(map);
          for (var s = 0; s < secondaryLine.length; s += Math.max(1, Math.floor(secondaryLine.length / 8))) {
            points.push(secondaryLine[s]);
          }
        }

        if (!state.isDelivered && primaryLine.length > 1) {
          activeRoute = L.polyline(primaryLine, {
            color: state.routeStatus === 'STALE' ? '#D97706' : '#FF2B85',
            weight: 4.5,
            dashArray: state.routeStatus === 'STALE' ? '5, 5' : null,
            opacity: 0.94,
            lineJoin: 'round',
            lineCap: 'round'
          }).addTo(map);
          for (var p = 0; p < primaryLine.length; p += Math.max(1, Math.floor(primaryLine.length / 10))) {
            points.push(primaryLine[p]);
          }
        }

        var stageKey = (state.isEnRoute ? 'E' : 'P') + ':' + (state.isDelivered ? 'D' : 'A');
        var stageChanged = lastStageKey !== null && lastStageKey !== stageKey;
        lastStageKey = stageKey;

        if (points.length > 0 && (!hasFitInitial || stageChanged || state.recenter)) {
          hasFitInitial = true;
          if (points.length === 1) {
            map.setView(points[0], 15, { animate: Boolean(state.recenter || stageChanged) });
          } else {
            map.fitBounds(L.latLngBounds(points), {
              padding: [36, 36],
              maxZoom: 16,
              animate: Boolean(state.recenter || stageChanged)
            });
          }
        }
      }

      window.__updateLiveMap = syncMap;
      window.addEventListener('message', function(event) {
        try {
          var data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
          if (data && data.type === 'LIVE_TRACKING_UPDATE') {
            syncMap(data.payload);
          }
        } catch (e) {}
      });

      syncMap(initial);
    })();
  </script>
</body>
</html>`;
}

export default function LiveTrackingMap({
  kitchenCoords,
  deliveryCoords,
  riderCoords,
  primaryRouteCoords = null,
  secondaryRouteCoords = null,
  routeStatus = 'OK',
  isDelivered = false,
  isEnRoute = true,
  riderName = 'Rider',
  kitchenName = 'Kitchen',
  recenterTrigger = 0,
  height = 196,
}) {
  const iframeRef = useRef(null);
  const webViewRef = useRef(null);
  const lastRecenterRef = useRef(recenterTrigger);

  const kitchen = toValidCoord(kitchenCoords);
  const delivery = toValidCoord(deliveryCoords);
  const rider = toValidCoord(riderCoords);
  const hasAnyCoords = Boolean(kitchen || delivery || rider);

  const safePrimary = useMemo(
    () => (Array.isArray(primaryRouteCoords) ? primaryRouteCoords : []),
    [primaryRouteCoords]
  );
  const safeSecondary = useMemo(
    () => (Array.isArray(secondaryRouteCoords) ? secondaryRouteCoords : []),
    [secondaryRouteCoords]
  );

  const payload = useMemo(
    () => ({
      kitchen,
      delivery,
      rider,
      primaryRouteCoords: safePrimary,
      secondaryRouteCoords: safeSecondary,
      routeStatus,
      isDelivered,
      isEnRoute,
      riderName,
      kitchenName,
    }),
    [
      kitchen?.latitude,
      kitchen?.longitude,
      delivery?.latitude,
      delivery?.longitude,
      rider?.latitude,
      rider?.longitude,
      safePrimary,
      safeSecondary,
      routeStatus,
      isDelivered,
      isEnRoute,
      riderName,
      kitchenName,
    ]
  );

  // Build initial HTML once when coordinates first arrive so iframe/WebView stays mounted during 5s updates.
  const html = useMemo(() => {
    if (!hasAnyCoords) return '';
    return buildLeafletHtml({ ...payload, recenter: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasAnyCoords]);

  const dispatchToMap = (recenter = false) => {
    if (!hasAnyCoords) return;
    const messagePayload = { ...payload, recenter };
    if (Platform.OS === 'web') {
      const win = iframeRef.current?.contentWindow;
      if (win) {
        win.postMessage({ type: 'LIVE_TRACKING_UPDATE', payload: messagePayload }, '*');
      }
    } else if (webViewRef.current?.injectJavaScript) {
      const serialized = JSON.stringify(messagePayload).replace(/</g, '\\u003c');
      webViewRef.current.injectJavaScript(
        `window.__updateLiveMap && window.__updateLiveMap(${serialized}); true;`
      );
    }
  };

  useEffect(() => {
    const recenter = recenterTrigger !== lastRecenterRef.current;
    lastRecenterRef.current = recenterTrigger;
    dispatchToMap(recenter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload, recenterTrigger]);

  if (!hasAnyCoords) {
    return (
      <View style={[styles.container, styles.placeholder, { height }]}>
        <AppIcon name="map-pin" size={22} color={colors.primary} />
        <AppText variant="caption" weight="bold" color="#59675E" style={styles.placeholderText}>
          Waiting for kitchen & delivery coordinates…
        </AppText>
      </View>
    );
  }

  return (
    <View style={[styles.container, { height }]}>
      {Platform.OS === 'web' ? (
        React.createElement('iframe', {
          ref: iframeRef,
          srcDoc: html,
          title: 'Live Order Tracking Map',
          onLoad: () => dispatchToMap(true),
          style: {
            width: '100%',
            height: '100%',
            border: 'none',
            display: 'block',
          },
        })
      ) : NativeWebView ? (
        <NativeWebView
          ref={webViewRef}
          source={{ html }}
          style={styles.webview}
          scrollEnabled={false}
          javaScriptEnabled
          domStorageEnabled
          originWhitelist={['*']}
          onLoadEnd={() => dispatchToMap(true)}
        />
      ) : (
        <View style={[styles.placeholder, { height }]}>
          <AppIcon name="map-pin" size={20} color={colors.primary} />
          <AppText variant="caption" color="#59675E" style={styles.placeholderText}>
            Live GPS active
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    backgroundColor: '#F3F4F6',
    overflow: 'hidden',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 8,
  },
  placeholderText: {
    textAlign: 'center',
  },
});
