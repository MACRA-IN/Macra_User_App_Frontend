/**
 * MapPinOverlay - the fixed centre pin, tooltip, coordinates pill, re-centre
 * button and "Locating doorstep..." badge drawn over a map. Shared by the native
 * Google map (NativeMapView) and the Leaflet fallback (RealMapView) so both look
 * the same. pointerEvents pass through to the map except on the button.
 */

import React from 'react';
import { View, StyleSheet, Pressable, ActivityIndicator, Animated } from 'react-native';
import colors from '../../theme/colors';
import AppIcon from '../common/AppIcon';
import AppText from '../common/AppText';
import { fontMetrics } from '../../theme/typography';

function MapPinOverlay({
  pinLiftAnim,
  latitude,
  longitude,
  tooltipTitle = 'Order will be delivered here',
  tooltipSubtitle = 'Place the pin at your exact location',
  onRecenterGps,
  isResolving = false,
}) {
  // Animated interpolations for pin lift & drop
  const pinTranslateY = pinLiftAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -18],
  });

  const pinShadowScale = pinLiftAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.65],
  });

  const pinShadowOpacity = pinLiftAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.15],
  });

  return (
    <>
      {/* Zepto-Style Fixed Central Pin & Floating Tooltip */}
      <View style={styles.centerPinAnchor} pointerEvents="none">
        {/* Floating Tooltip Bubble */}
        <Animated.View
          style={[
            styles.pinTooltip,
            {
              transform: [{ translateY: pinTranslateY }],
            },
          ]}
        >
          <AppText variant="tiny" weight="heavy" color="#FFFFFF" style={styles.tooltipTitleText}>
            {tooltipTitle}
          </AppText>
          <AppText variant="tiny" color="rgba(255,255,255,0.88)" style={styles.tooltipSubText}>
            {tooltipSubtitle}
          </AppText>
          <View style={styles.tooltipArrow} />
        </Animated.View>

        {/* Animated Pin Shadow (shrinks when pin lifts) */}
        <Animated.View
          style={[
            styles.pinShadow,
            {
              transform: [{ scale: pinShadowScale }],
              opacity: pinShadowOpacity,
            },
          ]}
        />

        {/* Animated Pin Marker Body (lifts up on drag, bounces down on release) */}
        <Animated.View
          style={[
            styles.pinAnimatedWrap,
            {
              transform: [{ translateY: pinTranslateY }],
            },
          ]}
        >
          <View style={styles.pinBody}>
            <View style={styles.pinInnerDot} />
          </View>
          <View style={styles.pinPoint} />
        </Animated.View>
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
            Locating doorstep...
          </AppText>
        </View>
      )}
    </>
  );
}

export default React.memo(MapPinOverlay);

const styles = StyleSheet.create({
  centerPinAnchor: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -100,
    // Box bottom (= pin tip) sits exactly on the map centre, which is the point that gets saved.
    marginTop: -90,
    width: 200,
    height: 90,
    alignItems: 'center',
    justifyContent: 'flex-end',
    zIndex: 10,
  },
  pinTooltip: {
    backgroundColor: 'rgba(20, 20, 24, 0.92)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  tooltipTitleText: {
    ...fontMetrics('caption'),
  },
  tooltipSubText: {
    ...fontMetrics('micro'),
    marginTop: 1,
  },
  tooltipArrow: {
    position: 'absolute',
    bottom: -5,
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 5,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: 'rgba(20, 20, 24, 0.92)',
  },
  pinAnimatedWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinShadow: {
    position: 'absolute',
    bottom: 2,
    width: 14,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  pinBody: {
    width: 34,
    height: 34,
    borderRadius: 17,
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
    width: 3.5,
    height: 9,
    backgroundColor: colors.primary,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    marginTop: -1,
  },
  coordPill: {
    position: 'absolute',
    top: 64, // Positioned cleanly below the search bar
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(20, 20, 24, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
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
    bottom: 76, // Clean spacing so it never overlaps Google attribution watermark
    right: 16,
    width: 46,
    height: 46,
    borderRadius: 23,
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
    bottom: 76, // Clean spacing so it never overlaps Google logo
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
    zIndex: 15,
  },
});
