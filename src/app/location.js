/**
 * Macra Food — Find Neighbourhood (Screen 1)
 * Allows customers to search their locality in Hyderabad, use GPS, or pick on map.
 * Supports testing of all 3 serviceability scenarios (Serviceable, Peak Capacity, Out of Coverage).
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable, ScrollView, Alert, Modal, Linking, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppInput,
  AppIcon,
  PrimaryButton,
  SecondaryButton,
  LoadingIndicator,
} from '../components';
import locationRepository from '../repositories/locationRepository';
import realTimeLocationService from '../services/location/realTimeLocationService';
import zoneService from '../services/zone';
import useCustomerStore from '../store/useCustomerStore';

export default function FindNeighbourhoodScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { selectedLocation, setSelectedLocation, savedAddresses } = useCustomerStore();

  const [query, setQuery] = useState('');
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [gpsError, setGpsError] = useState(null);
  const [permissionDeniedSim, setPermissionDeniedSim] = useState(false);

  // Phase 3 Flow State
  const [showExplainer, setShowExplainer] = useState(params.autoAcquire === 'true');
  const [isPermanentlyDenied, setIsPermanentlyDenied] = useState(false);
  const [isCoarseWarning, setIsCoarseWarning] = useState(false);
  const [gpsAcquiringStatus, setGpsAcquiringStatus] = useState(null);
  const [serviceZones, setServiceZones] = useState([]);

  useEffect(() => {
    loadLocations();
  }, []);

  const loadLocations = async () => {
    try {
      setLoading(true);
      const [res, zonesRes] = await Promise.all([
        locationRepository.getPopularLocations(),
        zoneService.getActiveZones(),
      ]);
      if (res.success) {
        setLocations(res.locations);
      }
      if (zonesRes.success && zonesRes.zones) {
        setServiceZones(zonesRes.zones);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (text) => {
    setQuery(text);
    try {
      const res = await locationRepository.searchLocations(text);
      if (res.success) {
        setLocations(res.locations);
      }
    } catch {
      // Fallback
    }
  };

  /**
   * Execute Phase 3 High-Accuracy GPS Acquisition:
   * 1. Check & request foreground fine permissions
   * 2. Handle Android 12+ Approximate (coarse) vs Precise requirement
   * 3. Handle device GPS hardware switch
   * 4. Watch position for 10-15s keeping best reading <= 30m
   * 5. Always route to Pin Delivery Spot screen for user doorstep confirmation
   */
  const handleExecutePreciseLocationFlow = async () => {
    try {
      setDetectingGps(true);
      setGpsError(null);
      setIsCoarseWarning(false);
      setIsPermanentlyDenied(false);

      // Unit test / dev simulation bypass check
      if (permissionDeniedSim) {
        setGpsError('Location permission denied (Simulation active). Please enable location.');
        setDetectingGps(false);
        return;
      }

      // 1. Request system permission
      const permRes = await realTimeLocationService.requestPermissions();

      if (!permRes.granted) {
        if (permRes.isCoarseOnly) {
          setIsCoarseWarning(true);
          setDetectingGps(false);
          return;
        }
        if (permRes.isPermanentlyDenied) {
          setIsPermanentlyDenied(true);
          setDetectingGps(false);
          return;
        }
        if (!permRes.servicesEnabled) {
          setGpsError('Device location is turned off. Please turn on GPS in device Settings.');
          setDetectingGps(false);
          return;
        }
        setGpsError('Location permission is required to detect your doorstep.');
        setDetectingGps(false);
        return;
      }

      // Close explainer dialog and show acquiring state
      setShowExplainer(false);
      setGpsAcquiringStatus('Connecting to GPS satellites...');

      // 2. High accuracy watch loop (10-15s timeout, <= 30m early exit, ignore cached > 30s)
      const posRes = await realTimeLocationService.acquireAccuratePosition(
        { timeoutMs: 12000 },
        (progress) => {
          if (progress.accuracy) {
            setGpsAcquiringStatus(`Refining accuracy: ~${Math.round(progress.accuracy)}m...`);
          }
        }
      );

      if (posRes.success && posRes.coords) {
        const lat = posRes.coords.latitude;
        const lng = posRes.coords.longitude;
        const accuracy = posRes.accuracyMeters || posRes.coords.accuracy || 20;
        const area = posRes.address?.area || 'Hyderabad';
        const formatted = posRes.formattedAddress || `${area}, Hyderabad`;

        setSelectedLocation({
          id: 'loc_gps_confirmed',
          latitude: lat,
          longitude: lng,
          area,
          city: 'Hyderabad',
          addressLine: formatted,
          accuracyMeters: accuracy,
        });

        // 3. Always end on the Pin Delivery Spot screen so the user confirms exact door
        router.push({
          pathname: '/location-pin',
          params: {
            lat: lat.toString(),
            lng: lng.toString(),
            area,
            street: posRes.address?.street || formatted,
            pincode: posRes.address?.pincode || '500081',
            formattedAddress: formatted,
            accuracyMeters: accuracy.toString(),
          },
        });
      } else {
        // Fallback to location-pin with default Hyderabad hub
        router.push({
          pathname: '/location-pin',
          params: {
            lat: '17.4483',
            lng: '78.3915',
            area: 'Madhapur',
          },
        });
      }
    } catch (err) {
      setGpsError('Unable to detect high-precision GPS. Please pin manually on map.');
    } finally {
      setDetectingGps(false);
      setGpsAcquiringStatus(null);
    }
  };

  const handleUseGps = () => {
    // If not already prompted via autoAcquire, show explainer first
    setShowExplainer(true);
  };

  const handleSelectArea = (loc) => {
    setSelectedLocation(loc);
    router.push({
      pathname: '/location-pin',
      params: {
        id: loc.id,
        lat: loc.latitude.toString(),
        lng: loc.longitude.toString(),
        area: loc.area,
        label: loc.label,
        addressLine: loc.addressLine,
        isKitchenBusy: loc.isKitchenBusy ? 'true' : 'false',
        isServiceable: loc.isServiceable === false ? 'false' : 'true',
      },
    });
  };

  const handleOpenMapPicker = () => {
    const lat = selectedLocation?.latitude || 17.4483;
    const lng = selectedLocation?.longitude || 78.3915;
    router.push({
      pathname: '/location-pin',
      params: {
        lat: lat.toString(),
        lng: lng.toString(),
        area: selectedLocation?.area || 'Madhapur',
        label: selectedLocation?.label || 'Hyderabad Hub',
      },
    });
  };

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.container}
      header={
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
            style={styles.backButton}
          >
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.headerTitles}>
            <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
              Find Neighbourhood
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Hyderabad • Fresh Macra Kitchens
            </AppText>
          </View>
        </View>
      }
    >
      {/* Search Bar */}
      <View style={styles.searchSection}>
        <AppInput
          value={query}
          onChangeText={handleSearch}
          placeholder="Search area, landmark or street in Hyderabad..."
          leftIcon={<AppIcon name="search" size={16} color={colors.textMuted} />}
          containerStyle={styles.searchInput}
        />
      </View>

      {/* GPS Action Card */}
      <Pressable
        onPress={handleUseGps}
        disabled={detectingGps}
        style={({ pressed }) => [
          styles.actionCard,
          pressed && styles.actionCardPressed,
        ]}
      >
        <View style={styles.iconCircleGps}>
          <AppIcon name="navigation" size={18} color={colors.accent} />
        </View>
        <View style={styles.cardTextContent}>
          <View style={styles.cardTitleRow}>
            <AppText variant="body" weight="bold" color={colors.primary}>
              Use Current Location
            </AppText>
            {detectingGps && <LoadingIndicator size="small" color={colors.primary} />}
          </View>
          <AppText variant="caption" color={colors.textSecondary}>
            Using device GPS for precise door-to-door delivery
          </AppText>
        </View>
        <AppIcon name="chevron-right" size={16} color={colors.textSecondary} />
      </Pressable>

      {/* GPS Acquiring Status Indicator */}
      {gpsAcquiringStatus ? (
        <View style={styles.acquiringBanner}>
          <LoadingIndicator size="small" color={colors.primary} />
          <AppText variant="caption" weight="bold" color={colors.primary} style={{ marginLeft: 10 }}>
            {gpsAcquiringStatus}
          </AppText>
        </View>
      ) : null}

      {/* Permanently Denied Blocking Card */}
      {isPermanentlyDenied ? (
        <View style={styles.deniedCard}>
          <View style={styles.deniedHeader}>
            <AppIcon name="alert" size={18} color="#DC2626" />
            <AppText variant="bodySmall" weight="bold" color="#DC2626" style={{ marginLeft: 8 }}>
              Location Permission Required
            </AppText>
          </View>
          <AppText variant="caption" color={colors.textSecondary} style={{ marginVertical: 6 }}>
            Macra needs precise location to deliver your food orders directly to your doorstep. Please enable location permissions in device Settings, or search manually.
          </AppText>
          <View style={styles.deniedButtonRow}>
            <Pressable
              onPress={() => Linking.openSettings()}
              style={styles.openSettingsBtn}
            >
              <AppText variant="caption" weight="bold" color="#FFFFFF">
                Open Settings
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => setIsPermanentlyDenied(false)}
              style={styles.manualFallbackBtn}
            >
              <AppText variant="caption" weight="bold" color={colors.primary}>
                Search / Pin Manually
              </AppText>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* Coarse Location Warning Banner (Android 12+ Approximate granted) */}
      {isCoarseWarning ? (
        <View style={styles.coarseWarningBanner}>
          <AppIcon name="alert" size={16} color="#D97706" />
          <View style={{ flex: 1, marginLeft: 8 }}>
            <AppText variant="caption" weight="bold" color="#B45309">
              Precise Location Needed
            </AppText>
            <AppText variant="tiny" color="#92400E">
              Approximate location is not accurate enough for doorstep delivery. Please allow Precise Location.
            </AppText>
            <Pressable
              onPress={handleExecutePreciseLocationFlow}
              style={{ marginTop: 6 }}
            >
              <AppText variant="caption" weight="bold" color={colors.primary}>
                Grant Precise Location →
              </AppText>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* Error Banner */}
      {gpsError ? (
        <View style={styles.errorBanner}>
          <AppIcon name="alert" size={14} color={colors.error} />
          <AppText variant="caption" weight="medium" color={colors.error} style={{ marginLeft: 6 }}>
            {gpsError}
          </AppText>
        </View>
      ) : null}

      {/* Permission Simulator Toggle (Testing Helper - DEV ONLY) */}
      {__DEV__ && (
        <Pressable
          onPress={() => setPermissionDeniedSim(!permissionDeniedSim)}
          style={styles.simRow}
        >
          <AppText variant="tiny" color={colors.textMuted}>
            [Dev Tool] GPS Permission Simulation:{' '}
            <AppText
              variant="tiny"
              weight="bold"
              color={permissionDeniedSim ? colors.accent : colors.secondary}
            >
              {permissionDeniedSim ? 'Simulate Denied' : 'Simulate Granted'} (tap to toggle)
            </AppText>
          </AppText>
        </Pressable>
      )}

      {/* Pin on Map Card */}
      <Pressable
        onPress={handleOpenMapPicker}
        style={({ pressed }) => [
          styles.actionCardMap,
          pressed && styles.actionCardPressed,
        ]}
      >
        <View style={styles.iconCircleMap}>
          <AppIcon name="map-pin" size={18} color={colors.primary} />
        </View>
        <View style={styles.cardTextContent}>
          <AppText variant="body" weight="bold" color={colors.primary}>
            Pin Spot on Interactive Map
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            Drag map marker to your exact apartment or villa gate
          </AppText>
        </View>
        <AppIcon name="chevron-right" size={16} color={colors.textSecondary} />
      </Pressable>

      {/* Phase 4A: Add Address Action Bar */}
      <Pressable
        onPress={handleOpenMapPicker}
        style={({ pressed }) => [
          styles.addAddressBar,
          pressed && { opacity: 0.85 },
        ]}
      >
        <AppIcon name="plus" size={16} color={colors.primary} />
        <AppText variant="bodySmall" weight="bold" color={colors.primary} style={{ marginLeft: 6 }}>
          + Add New Address
        </AppText>
      </Pressable>

      {/* Custom Explainer Modal (Phase 3 Requirement 1) */}
      <Modal
        visible={showExplainer}
        transparent
        animationType="fade"
        onRequestClose={() => setShowExplainer(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.explainerCard}>
            <View style={styles.explainerIconWrap}>
              <AppIcon name="navigation" size={28} color={colors.primary} />
            </View>
            <AppText variant="title3" weight="heavy" color={colors.forestGreen} style={{ textAlign: 'center', marginTop: 12 }}>
              We need your precise location
            </AppText>
            <AppText variant="bodySmall" color={colors.textSecondary} style={{ textAlign: 'center', marginTop: 8, lineHeight: 20 }}>
              To deliver your fresh meals to your doorstep or building gate without phone calls, Macra requires precise device location.
            </AppText>
            <PrimaryButton
              title="Allow Precise Location"
              onPress={handleExecutePreciseLocationFlow}
              style={{ marginTop: 18, width: '100%' }}
            />
            <Pressable
              onPress={() => setShowExplainer(false)}
              style={{ marginTop: 12, paddingVertical: 8 }}
            >
              <AppText variant="caption" weight="bold" color={colors.textMuted}>
                Search or Pin Manually
              </AppText>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Saved Addresses Section */}
      {savedAddresses && savedAddresses.length > 0 && (
        <View style={styles.section}>
          <AppText variant="title3" weight="bold" color={colors.forestGreen} style={styles.sectionHeader}>
            Saved Delivery Addresses
          </AppText>
          {savedAddresses.map((addr) => (
            <Pressable
              key={addr.id}
              onPress={() => handleSelectArea(addr)}
              style={({ pressed }) => [
                styles.savedAddressCard,
                pressed && styles.cardPressed,
              ]}
            >
              <View style={styles.savedIconCircle}>
                <AppIcon
                  name={addr.label === 'Home' ? 'home' : 'briefcase'}
                  size={15}
                  color={colors.primary}
                />
              </View>
              <View style={styles.savedTextCol}>
                <View style={styles.savedLabelRow}>
                  <AppText variant="body" weight="bold" color={colors.forestGreen}>
                    {addr.label}
                  </AppText>
                  {addr.isDefault && (
                    <View style={styles.defaultBadge}>
                      <AppText variant="tiny" weight="bold" color={colors.forestGreen}>
                        DEFAULT
                      </AppText>
                    </View>
                  )}
                </View>
                <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                  {addr.addressLine}
                </AppText>
              </View>
            </Pressable>
          ))}
        </View>
      )}

      {/* Active Delivery Zones (Phase 4B Specification) */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <AppText variant="title3" weight="bold" color={colors.forestGreen}>
            Active Delivery Zones
          </AppText>
          <AppText variant="tiny" weight="medium" color={colors.textMuted}>
            {serviceZones.length > 0 ? `${serviceZones.length} Zones Live` : 'Live Polygons'}
          </AppText>
        </View>

        {loading ? (
          <LoadingIndicator style={styles.loader} />
        ) : (
          <View style={styles.areaList}>
            {(serviceZones.length > 0 ? serviceZones : locations).map((item) => {
              const isZone = !!item.kitchenId;
              const centerLat = item.center?.lat || item.latitude || (item.polygon ? item.polygon[0].lat : 17.4483);
              const centerLng = item.center?.lng || item.longitude || (item.polygon ? item.polygon[0].lng : 78.3915);
              const label = item.name || item.label;
              const subtext = isZone
                ? `${item.kitchenName || 'Macra Cloud Kitchen'} • ~${item.etaMinutes || 25} mins • Min ₹${item.minOrder || 199}`
                : item.addressLine;

              return (
                <Pressable
                  key={item.id}
                  onPress={() =>
                    handleSelectArea({
                      id: item.id,
                      latitude: centerLat,
                      longitude: centerLng,
                      area: item.area || label.split(' ')[0],
                      label,
                      addressLine: subtext,
                      isServiceable: item.isServiceable !== false,
                      isKitchenBusy: item.isKitchenBusy === true,
                    })
                  }
                  style={({ pressed }) => [
                    styles.areaItemCard,
                    pressed && styles.cardPressed,
                  ]}
                >
                  <View style={styles.areaIconCol}>
                    <AppIcon name="map-pin" size={16} color={colors.accent} />
                  </View>
                  <View style={styles.areaTextCol}>
                    <View style={styles.areaTitleRow}>
                      <AppText variant="body" weight="bold" color={colors.forestGreen}>
                        {label}
                      </AppText>
                      <View style={styles.activeHubBadge}>
                        <AppText variant="tiny" weight="bold" color={colors.forestGreen}>
                          ACTIVE ZONE
                        </AppText>
                      </View>
                    </View>
                    <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                      {subtext}
                    </AppText>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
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
  searchSection: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  searchInput: {
    marginBottom: 0,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.xs,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  actionCardMap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sageGreenLight,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  actionCardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  iconCircleGps: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  iconCircleMap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  cardTextContent: {
    flex: 1,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: spacing.sm,
  },
  errorBanner: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  simRow: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.xs,
  },
  section: {
    marginTop: spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionHeader: {
    marginBottom: spacing.sm,
  },
  savedAddressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.xs,
  },
  savedIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  savedTextCol: {
    flex: 1,
  },
  savedLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  defaultBadge: {
    backgroundColor: colors.sageGreenLight,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 1,
    borderRadius: radius.xs,
    marginLeft: spacing.sm,
  },
  areaList: {
    marginTop: spacing.xs,
  },
  areaItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.sm,
  },
  cardPressed: {
    backgroundColor: colors.sageGreenLight,
  },
  areaIconCol: {
    width: 32,
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  areaTextCol: {
    flex: 1,
  },
  areaTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  activeHubBadge: {
    backgroundColor: colors.sageGreenLight,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  busyBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  uncoveredBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  loader: {
    marginVertical: spacing.lg,
  },
  acquiringBanner: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    marginVertical: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
  },
  deniedCard: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginVertical: spacing.xs,
  },
  deniedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deniedButtonRow: {
    flexDirection: 'row',
    marginTop: spacing.sm,
    gap: 10,
  },
  openSettingsBtn: {
    backgroundColor: '#DC2626',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.md,
  },
  manualFallbackBtn: {
    backgroundColor: '#FFFFFF',
    borderColor: colors.primary,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.md,
  },
  coarseWarningBanner: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    marginVertical: spacing.xs,
    flexDirection: 'row',
  },
  addAddressBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF0F5',
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: 12,
    marginVertical: spacing.xs,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  explainerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.xl,
    padding: spacing.xl,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  explainerIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFF0F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
