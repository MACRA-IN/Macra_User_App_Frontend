/**
 * Macra Food — Find Neighbourhood (Screen 1)
 * Allows customers to search their locality in Hyderabad, use GPS, or pick on map.
 * Supports testing of all 3 serviceability scenarios (Serviceable, Peak Capacity, Out of Coverage).
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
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
import useCustomerStore from '../store/useCustomerStore';

export default function FindNeighbourhoodScreen() {
  const router = useRouter();
  const { selectedLocation, setSelectedLocation, savedAddresses } = useCustomerStore();

  const [query, setQuery] = useState('');
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [gpsError, setGpsError] = useState(null);
  const [permissionDeniedSim, setPermissionDeniedSim] = useState(false);

  useEffect(() => {
    loadLocations();
  }, []);

  const loadLocations = async () => {
    try {
      setLoading(true);
      const res = await locationRepository.getPopularLocations();
      if (res.success) {
        setLocations(res.locations);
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

  const handleUseGps = async () => {
    try {
      setDetectingGps(true);
      setGpsError(null);

      // Request simulated permission
      const permRes = await locationRepository.requestLocationPermission(permissionDeniedSim);
      if (!permRes.granted) {
        setGpsError(permRes.message);
        return;
      }

      const res = await locationRepository.detectCurrentLocation(true);
      if (res.success) {
        setSelectedLocation(res.location);
        // Navigate to Pin delivery spot for confirmation
        router.push({
          pathname: '/location-pin',
          params: {
            lat: res.location.latitude.toString(),
            lng: res.location.longitude.toString(),
            area: res.location.area,
            label: res.location.label,
          },
        });
      }
    } catch (err) {
      setGpsError('Unable to detect current GPS location. Please select manually.');
    } finally {
      setDetectingGps(false);
    }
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

      {/* Permission Simulation / Denial Banner */}
      {gpsError ? (
        <View style={styles.errorBanner}>
          <AppIcon name="alert" size={14} color={colors.error} />
          <AppText variant="caption" weight="medium" color={colors.error}>
            {gpsError}
          </AppText>
        </View>
      ) : null}

      {/* Permission Simulator Toggle (Testing Helper) */}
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

      {/* Popular Areas in Hyderabad */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <AppText variant="title3" weight="bold" color={colors.forestGreen}>
            Popular Hyderabad Areas
          </AppText>
          <AppText variant="tiny" weight="medium" color={colors.textMuted}>
            Tap to test routing
          </AppText>
        </View>

        {loading ? (
          <LoadingIndicator style={styles.loader} />
        ) : (
          <View style={styles.areaList}>
            {locations.map((loc) => {
              const isBusy = loc.isKitchenBusy;
              const isUncovered = loc.isServiceable === false;

              return (
                <Pressable
                  key={loc.id}
                  onPress={() => handleSelectArea(loc)}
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
                        {loc.label}
                      </AppText>
                      {/* Scenario indicators */}
                      {isUncovered ? (
                        <View style={styles.uncoveredBadge}>
                          <AppText variant="tiny" weight="bold" color={colors.coral}>
                            OUT OF ZONE
                          </AppText>
                        </View>
                      ) : isBusy ? (
                        <View style={styles.busyBadge}>
                          <AppText variant="tiny" weight="bold" color="#D97706">
                            PEAK LOAD
                          </AppText>
                        </View>
                      ) : (
                        <View style={styles.activeHubBadge}>
                          <AppText variant="tiny" weight="bold" color={colors.forestGreen}>
                            ACTIVE HUB
                          </AppText>
                        </View>
                      )}
                    </View>
                    <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                      {loc.addressLine}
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
});
