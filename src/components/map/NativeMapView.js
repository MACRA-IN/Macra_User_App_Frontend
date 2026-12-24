/**
 * NativeMapView - native Google map (react-native-maps, PROVIDER_GOOGLE) for the
 * location picker. Same props as RealMapView.
 *
 * Smoothness rules:
 * - initialRegion only (never a controlled `region`): the map owns the camera while
 *   the user drags; React does not re-render on every frame.
 * - The centre lives in a ref during the drag; onLocationChange fires once, when
 *   the map settles (onRegionChangeComplete).
 * - animateToRegion only for deliberate moves (GPS button, chosen search result),
 *   detected as a latitude/longitude prop change that did not come from the map.
 * - The pin is a fixed overlay (MapPinOverlay), not a marker.
 */

import React, { useRef, useEffect, useCallback, useMemo, useState, useLayoutEffect } from 'react';
import { View, StyleSheet, Platform, Animated } from 'react-native';
import MapView, { PROVIDER_GOOGLE, Polygon } from 'react-native-maps';
import ENV from '../../config/env';
import MapPinOverlay from './MapPinOverlay';
import { zoomToDelta, sameCoord, isValidCoord } from '../../utils/mapGeo';

const ANIMATE_MS = 450;

function NativeMapView({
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
  const mapRef = useRef(null);
  const [pinLiftAnim] = useState(() => new Animated.Value(0));
  const draggingRef = useRef(false);
  // Last centre the map itself reported (or was sent to), so prop echoes are ignored.
  const centerRef = useRef({ latitude, longitude });
  const deltaRef = useRef(zoomToDelta(zoom));
  const [initialRegion] = useState(() => ({ latitude, longitude, ...zoomToDelta(zoom) }));

  const onDragStateRef = useRef(onDragStateChange);
  const onLocationRef = useRef(onLocationChange);
  useLayoutEffect(() => {
    onDragStateRef.current = onDragStateChange;
    onLocationRef.current = onLocationChange;
  }, [onDragStateChange, onLocationChange]);

  const liftPin = useCallback((up) => {
    Animated.spring(pinLiftAnim, {
      toValue: up ? 1 : 0,
      friction: up ? 6 : 5,
      tension: up ? 90 : 80,
      useNativeDriver: true,
    }).start();
  }, [pinLiftAnim]);

  // Finger on the map: lift the pin once per gesture.
  const handlePanDrag = useCallback(() => {
    if (draggingRef.current) return;
    draggingRef.current = true;
    onDragStateRef.current?.(true);
    liftPin(true);
  }, [liftPin]);

  const handleRegionChangeComplete = useCallback((region) => {
    if (!region) return;
    deltaRef.current = { latitudeDelta: region.latitudeDelta, longitudeDelta: region.longitudeDelta };
    if (draggingRef.current) {
      draggingRef.current = false;
      onDragStateRef.current?.(false);
      liftPin(false);
    }
    const next = { latitude: region.latitude, longitude: region.longitude };
    if (!isValidCoord(next.latitude, next.longitude) || sameCoord(next, centerRef.current)) return;
    centerRef.current = next;
    onLocationRef.current?.(next.latitude, next.longitude);
  }, [liftPin]);

  // Deliberate moves from the screen (search result, GPS button).
  useEffect(() => {
    const target = { latitude: Number(latitude), longitude: Number(longitude) };
    if (!isValidCoord(target.latitude, target.longitude) || sameCoord(target, centerRef.current)) return;
    centerRef.current = target;
    mapRef.current?.animateToRegion({ ...target, ...deltaRef.current }, ANIMATE_MS);
  }, [latitude, longitude]);

  const polygons = useMemo(
    () => (zones || [])
      .filter((z) => Array.isArray(z?.polygonCoordinates) && z.polygonCoordinates.length >= 3)
      .map((z, i) => ({
        key: z.id || `zone-${i}`,
        // GeoJSON order is [lng, lat].
        coordinates: z.polygonCoordinates.map((c) => ({ latitude: c[1], longitude: c[0] })),
      })),
    [zones]
  );

  return (
    <View style={[styles.container, style]}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFill}
        initialRegion={initialRegion}
        onPanDrag={handlePanDrag}
        onRegionChangeComplete={handleRegionChangeComplete}
        showsUserLocation={Boolean(userGps)}
        showsMyLocationButton={false}
        showsCompass={false}
        showsBuildings
        showsIndoors={false}
        showsTraffic={false}
        showsPointsOfInterest
        toolbarEnabled={false}
        moveOnMarkerPress={false}
        rotateEnabled={false}
        pitchEnabled={false}
        scrollEnabled={interactive}
        zoomEnabled={interactive}
        minZoomLevel={12}
        maxZoomLevel={20}
        loadingEnabled
        loadingBackgroundColor="#E8ECEF"
        mapPadding={Platform.OS === 'android' ? { top: 0, right: 0, bottom: 56, left: 0 } : undefined}
      >
        {polygons.map((p) => (
          <Polygon
            key={p.key}
            coordinates={p.coordinates}
            strokeColor="#B8004A"
            strokeWidth={2}
            fillColor="rgba(255, 43, 133, 0.08)"
            lineDashPattern={[5, 5]}
          />
        ))}
      </MapView>

      <MapPinOverlay
        pinLiftAnim={pinLiftAnim}
        latitude={Number(latitude)}
        longitude={Number(longitude)}
        tooltipTitle={tooltipTitle}
        tooltipSubtitle={tooltipSubtitle}
        onRecenterGps={onRecenterGps}
        isResolving={isResolving}
      />
    </View>
  );
}

export default React.memo(NativeMapView);

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    position: 'relative',
    backgroundColor: '#E8ECEF',
    overflow: 'hidden',
  },
});
