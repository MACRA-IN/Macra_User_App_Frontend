/**
 * Macra Food — Pin Delivery Spot (Screen 2)
 * Interactive vector map representation allowing customers to fine-tune their delivery pin.
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable, Dimensions } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
  PrimaryButton,
  SecondaryButton,
  LoadingIndicator,
} from '../components';
import locationRepository from '../repositories/locationRepository';
import useCustomerStore from '../store/useCustomerStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function PinDeliverySpotScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { setSelectedLocation } = useCustomerStore();

  const [latitude, setLatitude] = useState(
    params.lat ? parseFloat(params.lat) : 17.4483
  );
  const [longitude, setLongitude] = useState(
    params.lng ? parseFloat(params.lng) : 78.3915
  );
  const [resolvedAddress, setResolvedAddress] = useState({
    area: params.area || 'Madhapur',
    street: params.addressLine || 'Image Gardens Road, VIP Hills',
    city: 'Hyderabad',
    pincode: '500081',
    fullFormattedAddress: `${params.addressLine || 'Image Gardens Road'}, ${params.area || 'Madhapur'}, Hyderabad`,
  });
  const [isResolving, setIsResolving] = useState(false);

  // Offset coordinates when panning
  const handleNudgePin = (deltaLat, deltaLng) => {
    const newLat = Number((latitude + deltaLat).toFixed(4));
    const newLng = Number((longitude + deltaLng).toFixed(4));
    setLatitude(newLat);
    setLongitude(newLng);
    reverseGeocode(newLat, newLng);
  };

  const reverseGeocode = async (lat, lng) => {
    try {
      setIsResolving(true);
      const res = await locationRepository.reverseGeocodePin(lat, lng);
      if (res.success) {
        setResolvedAddress(res.address);
      }
    } finally {
      setIsResolving(false);
    }
  };

  const handleConfirmPin = () => {
    // Preserve scenario flags if passed from area list
    const isKitchenBusy = params.isKitchenBusy === 'true';
    const isServiceable = params.isServiceable !== 'false';

    const confirmedLocation = {
      id: params.id || `pin_${Date.now()}`,
      label: resolvedAddress.street,
      addressLine: resolvedAddress.fullFormattedAddress,
      area: resolvedAddress.area,
      city: 'Hyderabad',
      pincode: resolvedAddress.pincode,
      latitude,
      longitude,
      isKitchenBusy,
      isServiceable,
    };

    setSelectedLocation(confirmedLocation);

    // Proceed to Complete Address
    router.push({
      pathname: '/location-complete',
      params: {
        lat: latitude.toString(),
        lng: longitude.toString(),
        area: resolvedAddress.area,
        street: resolvedAddress.street,
        pincode: resolvedAddress.pincode,
        isKitchenBusy: isKitchenBusy ? 'true' : 'false',
        isServiceable: isServiceable ? 'true' : 'false',
      },
    });
  };

  return (
    <ScreenContainer
      safeArea
      contentContainerStyle={styles.container}
      header={
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/location'))}
            style={styles.backButton}
          >
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.headerTitles}>
            <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
              Pin Delivery Spot
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Move pin to your doorstep or building gate
            </AppText>
          </View>
        </View>
      }
    >
      {/* Interactive Vector Map Canvas */}
      <View style={styles.mapCanvas}>
        {/* Background Grid & Landmarks */}
        <View style={styles.mapParkBlock} />
        <View style={styles.mapWaterBody} />
        <View style={styles.mapRoadHorizontal1} />
        <View style={styles.mapRoadHorizontal2} />
        <View style={styles.mapRoadVertical1} />
        <View style={styles.mapRoadVertical2} />

        {/* Map Landmark Labels */}
        <View style={[styles.landmarkTag, { top: 30, left: 24 }]}>
          <AppText variant="tiny" weight="bold" color={colors.primary}>
            Mindspace IT Park
          </AppText>
        </View>
        <View style={[styles.landmarkTag, { top: 75, right: 20 }]}>
          <AppText variant="tiny" weight="bold" color="#1E3A8A">
            Durgam Cheruvu Lake
          </AppText>
        </View>
        <View style={[styles.landmarkTag, { bottom: 80, left: 30 }]}>
          <AppText variant="tiny" weight="bold" color={colors.primary}>
            Inorbit Mall
          </AppText>
        </View>

        {/* Delivery Radius Ring */}
        <View style={styles.deliveryRadiusRing} />

        {/* Center Animated Delivery Pin Marker */}
        <View style={styles.pinCenterContainer} pointerEvents="none">
          <View style={styles.pinPulseRing} />
          <View style={styles.pinHead}>
            <View style={styles.pinInnerWhite} />
          </View>
          <View style={styles.pinStem} />
          <View style={styles.pinShadow} />
        </View>

        {/* Coordinate Badge Overlay */}
        <View style={styles.coordsBadge}>
          <AppIcon name="navigation" size={10} color={colors.primary} />
          <AppText variant="tiny" weight="medium" color={colors.primary} style={{ marginLeft: 4 }}>
            {latitude.toFixed(4)}° N, {longitude.toFixed(4)}° E
          </AppText>
        </View>

        {/* Pan Directional Controls (Mock Nudge Buttons) */}
        <View style={styles.nudgeContainer}>
          <Pressable
            onPress={() => handleNudgePin(0.002, 0)}
            style={styles.nudgeButton}
          >
            <AppText variant="caption" weight="bold">
              ▲
            </AppText>
          </Pressable>
          <View style={styles.nudgeRow}>
            <Pressable
              onPress={() => handleNudgePin(0, -0.002)}
              style={styles.nudgeButton}
            >
              <AppText variant="caption" weight="bold">
                ◀
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => {
                setLatitude(17.4483);
                setLongitude(78.3915);
                reverseGeocode(17.4483, 78.3915);
              }}
              style={[styles.nudgeButton, styles.nudgeCenter]}
            >
              <AppText variant="tiny" weight="bold" color={colors.forestGreen}>
                RESET
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => handleNudgePin(0, 0.002)}
              style={styles.nudgeButton}
            >
              <AppText variant="caption" weight="bold">
                ▶
              </AppText>
            </Pressable>
          </View>
          <Pressable
            onPress={() => handleNudgePin(-0.002, 0)}
            style={styles.nudgeButton}
          >
            <AppText variant="caption" weight="bold">
              ▼
            </AppText>
          </Pressable>
        </View>
      </View>

      {/* Pinned Location Bottom Card */}
      <View style={styles.bottomCard}>
        <View style={styles.dragPill} />

        <View style={styles.addressInfoRow}>
          <View style={styles.spotIconCircle}>
            <AppIcon name="map-pin" size={20} color={colors.accent} />
          </View>
          <View style={styles.addressTextContent}>
            <View style={styles.areaTitleRow}>
              <AppText variant="body" weight="heavy" color={colors.forestGreen}>
                {resolvedAddress.area}
              </AppText>
              {isResolving && <LoadingIndicator size="small" color={colors.forestGreen} />}
            </View>
            <AppText variant="caption" color={colors.textPrimary} numberOfLines={2}>
              {resolvedAddress.street}
            </AppText>
            <AppText variant="tiny" color={colors.textMuted}>
              {resolvedAddress.city} • PIN: {resolvedAddress.pincode}
            </AppText>
          </View>
        </View>

        <View style={styles.ctaRow}>
          <PrimaryButton
            title="Confirm Delivery Spot"
            onPress={handleConfirmPin}
            size="large"
            style={styles.confirmBtn}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
    zIndex: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  headerTitles: {
    flex: 1,
  },
  mapCanvas: {
    flex: 1,
    backgroundColor: '#EAEFE9', // Subtle earthy map canvas
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapParkBlock: {
    position: 'absolute',
    top: 20,
    left: 20,
    width: 140,
    height: 120,
    backgroundColor: '#D1E7DD',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#B8DACD',
  },
  mapWaterBody: {
    position: 'absolute',
    top: 60,
    right: -20,
    width: 130,
    height: 140,
    backgroundColor: '#DBEAFE',
    borderRadius: 65,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  mapRoadHorizontal1: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 150,
    height: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#D1D5DB',
  },
  mapRoadHorizontal2: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 90,
    height: 14,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#D1D5DB',
  },
  mapRoadVertical1: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 170,
    width: 18,
    backgroundColor: '#FFFFFF',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#D1D5DB',
  },
  mapRoadVertical2: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 70,
    width: 12,
    backgroundColor: '#FFFFFF',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#D1D5DB',
  },
  landmarkTag: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  deliveryRadiusRing: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 2,
    borderColor: 'rgba(27, 67, 50, 0.25)',
    backgroundColor: 'rgba(216, 243, 220, 0.25)',
  },
  pinCenterContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28, // Offset center to pin tip
  },
  pinPulseRing: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(27, 67, 50, 0.15)',
  },
  pinHead: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.forestGreen,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  pinInnerWhite: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
  },
  pinStem: {
    width: 3,
    height: 14,
    backgroundColor: colors.forestGreen,
  },
  pinShadow: {
    width: 14,
    height: 5,
    borderRadius: 7,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    marginTop: 2,
  },
  coordsBadge: {
    position: 'absolute',
    top: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
  },
  nudgeContainer: {
    position: 'absolute',
    right: 16,
    bottom: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    padding: spacing.xs,
    borderRadius: radius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  nudgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 2,
  },
  nudgeButton: {
    width: 34,
    height: 34,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: radius.sm,
    margin: 2,
  },
  nudgeCenter: {
    backgroundColor: colors.sageGreenLight,
  },
  bottomCard: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 8,
  },
  dragPill: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderLight,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  addressInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  spotIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  addressTextContent: {
    flex: 1,
  },
  areaTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  ctaRow: {
    marginTop: spacing.xs,
  },
  confirmBtn: {
    marginBottom: spacing.xs,
  },
});

