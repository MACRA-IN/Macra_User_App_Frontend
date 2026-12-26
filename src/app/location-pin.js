/**
 * Macra Food — Pin Delivery Spot (Screen 2 - Zepto-Style Precision)
 *
 * Features:
 * - Fixed central pin with animated spring lift on drag and drop on release
 * - Opens at high precision zoom (18.5) showing building footprints and gates
 * - Real Google Maps roadmap tiles with building footprints
 * - Tooltip over the pin: "Order will be delivered here. Place the pin at your exact location"
 * - Blue dot with GPS accuracy circle + floating re-center button
 * - Google Places autocomplete search bar (India only, 300ms debounce) that moves the map
 * - Reverse-geocoding only on map idle (250ms debounce, cancelled when stale, cached by 5-decimal coordinates)
 * - Delivery zone point-in-polygon verification; disables Confirm button if outside coverage
 * - Standardized output: { latitude, longitude, formattedAddress, area, city, pincode, placeId, accuracyMeters }
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Dimensions,
  TextInput,
  ScrollView,
  Keyboard,
  Animated,
  Platform,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import ENV from '../config/env';
import { colors, spacing, radius, shadows, typography } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
  PrimaryButton,
  LoadingIndicator,
} from '../components';
import LocationMapPicker from '../components/map/LocationMapPicker';
import locationRepository from '../repositories/locationRepository';
import kitchenRepository from '../repositories/kitchenRepository';
import placesSearchService from '../services/location/placesSearchService';
import realTimeLocationService from '../services/location/realTimeLocationService';
import useCustomerStore from '../store/useCustomerStore';
import useLocationStore from '../store/useLocationStore';
import { fontStyle } from '../theme/typography';
import { LruCache, coordKey, distanceMeters, gpsNoticeFor } from '../utils/mapGeo';

// Reverse-geocode and search results, shared across visits to this screen.
// Keys: coordinates rounded to 5 decimals (about 1 m) / query + coarse position.
const geocodeCache = new LruCache(100);
const searchCache = new LruCache(40);
const SETTLE_DEBOUNCE_MS = 250;
const SEARCH_DEBOUNCE_MS = 300;

export default function PinDeliverySpotScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { setSelectedLocation } = useCustomerStore();

  const [latitude, setLatitude] = useState(
    params.lat ? parseFloat(params.lat) : ENV.defaultMapCenter.latitude
  );
  const [longitude, setLongitude] = useState(
    params.lng ? parseFloat(params.lng) : ENV.defaultMapCenter.longitude
  );

  const [resolvedAddress, setResolvedAddress] = useState({
    area: params.area || '',
    street: params.addressLine || 'Loading doorstep address...',
    city: params.city || '',
    pincode: params.pincode || '',
    fullFormattedAddress: params.addressLine || '',
    placeId: params.placeId || `loc_${Date.now()}`,
  });

  const [isResolving, setIsResolving] = useState(false);
  const [isMapDragging, setIsMapDragging] = useState(false);

  // Active service zones & coverage verification
  const [activeZones, setActiveZones] = useState([]);
  const [zoneStatus, setZoneStatus] = useState({
    isServiceable: true,
    zone: null,
    kitchenName: 'Macra Cloud Kitchen',
    deliveryFee: 0,
    etaMinutes: null,
    message: '',
  });

  // User's actual device hardware GPS for blue dot and accuracy circle
  const [userGps, setUserGps] = useState(null);

  // Google Places Search Bar state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const [gpsNotice, setGpsNotice] = useState(null);

  const debounceTimerRef = useRef(null);
  const searchDebounceRef = useRef(null);
  const resolveSeqRef = useRef(0);
  const geocodeAbortRef = useRef(null);
  const searchAbortRef = useRef(null);
  const searchSeqRef = useRef(0);
  const mountedRef = useRef(true);

  // 1. Fetch initial device GPS coordinates for blue accuracy circle
  //    Last known position first (instant), then one fresh fix. No permission prompt here:
  //    the "my location" button asks when the user wants it.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const perm = await realTimeLocationService.checkPermissions();
        if (!perm.granted) return;
        const last = await realTimeLocationService.getLastKnownCoords();
        if (alive && last) setUserGps({ latitude: last.latitude, longitude: last.longitude, accuracyMeters: last.accuracy || 20 });
        const fresh = await realTimeLocationService.getFreshCoords({ timeoutMs: 8000 });
        if (alive && fresh) setUserGps({ latitude: fresh.latitude, longitude: fresh.longitude, accuracyMeters: fresh.accuracy || 20 });
      } catch (_) {}
    })();
    return () => {
      alive = false;
    };
  }, []);

  // 2. Initialize active zones empty until kitchen assignment resolves coverage
  useEffect(() => {
    setActiveZones([]);
  }, []);

  // 3. Clear timers on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
      geocodeAbortRef.current?.abort();
      searchAbortRef.current?.abort();
    };
  }, []);

  // 4. Reverse Geocode & Zone Validation on Idle
  //    The previous address stays on screen while this runs (slim loading line only).
  const reverseGeocodeAndValidateZone = useCallback(async (lat, lng) => {
    const seq = ++resolveSeqRef.current;
    geocodeAbortRef.current?.abort();
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    geocodeAbortRef.current = controller;
    const key = coordKey(lat, lng);
    let safetyTimer = null;
    try {
      setIsResolving(true);
      // Safety cap so slow reverse-geocoding can never leave "Locating Doorstep..." stuck forever.
      safetyTimer = setTimeout(() => {
        if (seq === resolveSeqRef.current && mountedRef.current) {
          setIsResolving(false);
        }
      }, 6000);

      const cached = key ? geocodeCache.get(key) : undefined;
      // Address and delivery-area check run in parallel, and each shows as soon as it arrives: the
      // doorstep address no longer waits for the (slower) kitchen check. Confirm stays disabled
      // (isResolving) until both are done.
      const addressStep = (cached
        ? Promise.resolve(cached)
        : locationRepository
            .reverseGeocodePin(lat, lng, { signal: controller?.signal })
            .catch(() => ({ success: false }))
      ).then((res) => {
        if (seq !== resolveSeqRef.current || res?.aborted) return;
        if (!cached && key && res?.success && res?.address) geocodeCache.set(key, res);
        if (res?.success && res?.address) {
          const addr = res.address;
          setResolvedAddress({
            ...addr,
            street: addr.street || addr.fullFormattedAddress || addr.area || 'Pinned delivery spot',
          });
        } else {
          setResolvedAddress((prev) => ({
            ...prev,
            street: prev.fullFormattedAddress || prev.area || prev.street || 'Pinned delivery spot',
          }));
        }
      });

      const zoneStep = kitchenRepository
        .assignKitchen({ latitude: lat, longitude: lng })
        .catch(() => null)
        .then((zoneCheck) => {
          if (seq !== resolveSeqRef.current || !zoneCheck) return;
          setZoneStatus({
            isServiceable: Boolean(zoneCheck.isServiceable),
            zone: zoneCheck.assignedKitchen || null,
            kitchenName: zoneCheck.assignedKitchen?.name || 'Macra Cloud Kitchen',
            deliveryFee: zoneCheck.deliveryFee ?? 0,
            etaMinutes:
              zoneCheck.assignedKitchen?.estimatedDeliveryMinutes ??
              zoneCheck.estimatedDeliveryMinutes ??
              null,
            message: zoneCheck.assignmentReason || zoneCheck.message || '',
          });
        });

      await Promise.all([addressStep, zoneStep]);
    } catch (_) {
    } finally {
      if (safetyTimer) clearTimeout(safetyTimer);
      if (seq === resolveSeqRef.current) {
        setIsResolving(false);
      }
    }
  }, []);

  // Run initial reverse geocode on screen entry
  useEffect(() => {
    reverseGeocodeAndValidateZone(latitude, longitude);
  }, []);

  // 5. Map settled (the map reports once, when the drag ends): resolve after 250 ms.
  const scheduleResolve = useCallback((newLat, newLng) => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    if (!mountedRef.current) return;
    // Pending from the moment the point changes, so Confirm never pairs new coordinates with the old address.
    setIsResolving(true);
    debounceTimerRef.current = setTimeout(() => {
      reverseGeocodeAndValidateZone(newLat, newLng);
    }, SETTLE_DEBOUNCE_MS);
  }, [reverseGeocodeAndValidateZone]);

  const handleLocationChange = useCallback((newLat, newLng) => {
    setLatitude(newLat);
    setLongitude(newLng);
    scheduleResolve(newLat, newLng);
  }, [scheduleResolve]);

  // 6. Google Places Search Query Handler (300ms debounce)
  const handleSearchChange = (text) => {
    setSearchQuery(text);

    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }

    if (!text || text.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const near = userGps || { latitude, longitude };
    const cacheKey = `${text.trim().toLowerCase()}|${coordKey(near.latitude, near.longitude, 2)}`;
    const cached = searchCache.get(cacheKey);
    if (cached) {
      searchAbortRef.current?.abort();
      searchSeqRef.current += 1;
      setSearchResults(cached);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    searchDebounceRef.current = setTimeout(async () => {
      const seq = ++searchSeqRef.current;
      searchAbortRef.current?.abort();
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      searchAbortRef.current = controller;
      try {
        const res = await locationRepository.searchLocations(text, {
          coords: near,
          signal: controller?.signal,
        });
        if (seq !== searchSeqRef.current) return;
        if (res.success && res.locations) {
          searchCache.set(cacheKey, res.locations);
          setSearchResults(res.locations);
        }
      } catch (_) {
        if (seq === searchSeqRef.current && !controller?.signal?.aborted) setSearchResults([]);
      } finally {
        if (seq === searchSeqRef.current) setIsSearching(false);
      }
    }, SEARCH_DEBOUNCE_MS);
  };

  const handleSelectSearchResult = async (loc) => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    Keyboard.dismiss();
    setSearchQuery('');
    setSearchResults([]);
    setIsSearchFocused(false);

    let newLat = Number(loc.latitude);
    let newLng = Number(loc.longitude);
    if (loc.latitude == null || loc.longitude == null || !Number.isFinite(newLat) || !Number.isFinite(newLng)) {
      const details = await placesSearchService.getPlaceDetails(loc.placeId || loc.id).catch(() => null);
      if (details?.latitude != null && details?.longitude != null) {
        newLat = Number(details.latitude);
        newLng = Number(details.longitude);
      }
    }
    if (!mountedRef.current || !Number.isFinite(newLat) || !Number.isFinite(newLng) || (newLat === 0 && newLng === 0)) {
      return;
    }

    setLatitude(newLat);
    setLongitude(newLng);
    reverseGeocodeAndValidateZone(newLat, newLng);
  };

  // 7. "My location": last known position at once, then refine with one fresh fix.
  //    Clear messages for permission denied / GPS off / no fix.
  const moveToGps = useCallback((fix) => {
    if (!mountedRef.current) return;
    setLatitude(fix.latitude);
    setLongitude(fix.longitude);
    setUserGps({ latitude: fix.latitude, longitude: fix.longitude, accuracyMeters: fix.accuracy || 20 });
    scheduleResolve(fix.latitude, fix.longitude);
  }, [scheduleResolve]);

  const handleRecenterCurrentGps = async () => {
    setGpsNotice(null);
    try {
      let perm = await realTimeLocationService.checkPermissions();
      if (!perm.granted) perm = await realTimeLocationService.requestPermissions();
      if (perm.servicesEnabled === false) {
        setGpsNotice('gps-off');
        return;
      }
      if (!perm.granted) {
        setGpsNotice('permission');
        return;
      }
      setIsResolving(true);
      const last = await realTimeLocationService.getLastKnownCoords();
      if (last) moveToGps(last);
      const fresh = await realTimeLocationService.getFreshCoords({ timeoutMs: 8000 });
      if (fresh && (!last || distanceMeters(last, fresh) > 15)) moveToGps(fresh);
      if (!last && !fresh) {
        setGpsNotice('timeout');
        setIsResolving(false);
      }
    } catch (_) {
      setGpsNotice('timeout');
      setIsResolving(false);
    }
  };

  // 8. Confirm Pin and Proceed
  const handleConfirmPin = () => {
    if (isResolving || isMapDragging) return;
    if (params.fromAddressEdit === 'true' && !zoneStatus.isServiceable) return;

    const confirmedLocation = {
      id: params.id || `pin_${Date.now()}`,
      latitude,
      longitude,
      formattedAddress: resolvedAddress.fullFormattedAddress || resolvedAddress.street,
      area: resolvedAddress.area || '',
      city: resolvedAddress.city || '',
      pincode: resolvedAddress.pincode || '',
      placeId: resolvedAddress.placeId || `loc_${Date.now()}`,
      accuracyMeters: userGps?.accuracyMeters || 15,
      isKitchenBusy: params.isKitchenBusy === 'true',
      isServiceable: zoneStatus.isServiceable,
      kitchenName: zoneStatus.kitchenName,
    };

    setSelectedLocation(confirmedLocation);
    if (params.fromAddressEdit !== 'true') {
      useCustomerStore.getState().setSelectedAddress(null);
    }

    useLocationStore.getState().setDeliveryLocation({
      id: params.id || `pin_${Date.now()}`,
      source: params.fromSearch === 'true' ? 'searched' : 'device',
      latitude,
      longitude,
      formattedAddress: resolvedAddress.fullFormattedAddress || resolvedAddress.street,
      addressLine: resolvedAddress.fullFormattedAddress || resolvedAddress.street,
      area: resolvedAddress.area || '',
      city: resolvedAddress.city || '',
      pincode: resolvedAddress.pincode || '',
      label: params.name || resolvedAddress.area || 'Confirmed Pin',
      accuracyMeters: userGps?.accuracyMeters || 15,
      isServiceable: zoneStatus.isServiceable,
      kitchenName: zoneStatus.kitchenName,
    });

    if (params.fromAddressEdit === 'true') {
      // Save into store so address-edit reliably updates on Web & Mobile stacks when returning.
      useLocationStore.getState().setPendingPinnedLocation({
        latitude,
        longitude,
        area: resolvedAddress.area || '',
        pincode: resolvedAddress.pincode || '',
        city: resolvedAddress.city || '',
        addressLine: resolvedAddress.fullFormattedAddress || resolvedAddress.street || '',
        pinAt: Date.now(),
      });
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace({
          pathname: '/address-edit',
          params: {
            ...(params.id ? { id: params.id } : {}),
            ...(params.returnTo ? { returnTo: params.returnTo } : {}),
            lat: latitude.toString(),
            lng: longitude.toString(),
            area: resolvedAddress.area || '',
            pincode: resolvedAddress.pincode || '',
            city: resolvedAddress.city || '',
            pinAt: String(Date.now()),
          },
        });
      }
      return;
    }

    if (zoneStatus.zone) {
      useCustomerStore.getState().setAssignedKitchen(zoneStatus.zone);
    }

    if (params.fromSearch === 'true') {
      const target = typeof params.returnTo === 'string' && params.returnTo.startsWith('/') ? params.returnTo : '/home';
      if (target !== '/home' && typeof router.dismissTo === 'function') {
        try {
          router.dismissTo(target);
          return;
        } catch (_) {}
      }
      router.replace(target);
      return;
    }

    // Proceed to Complete Address Details
    router.push({
      pathname: '/location-complete',
      params: {
        lat: latitude.toString(),
        lng: longitude.toString(),
        area: resolvedAddress.area,
        street: resolvedAddress.street,
        pincode: resolvedAddress.pincode,
        city: resolvedAddress.city || '',
        formattedAddress: resolvedAddress.fullFormattedAddress,
        placeId: resolvedAddress.placeId,
        accuracyMeters: (userGps?.accuracyMeters || 15).toString(),
        isKitchenBusy: params.isKitchenBusy === 'true' ? 'true' : 'false',
        isServiceable: zoneStatus.isServiceable ? 'true' : 'false',
      },
    });
  };

  const isConfirmDisabled =
    isResolving ||
    isMapDragging ||
    (params.fromAddressEdit === 'true' && !zoneStatus.isServiceable) ||
    !(resolvedAddress?.fullFormattedAddress || resolvedAddress?.area || resolvedAddress?.street);

  return (
    <ScreenContainer
      safeArea
      contentContainerStyle={styles.container}
      header={
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/location'))}
            style={styles.backButton}
            hitSlop={8}
            accessibilityLabel="Back"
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
      {/* Search Bar with Google Places Autocomplete */}
      <View style={styles.searchBarWrapper}>
        <View style={styles.searchBarPill}>
          <AppIcon name="search" size={16} color={colors.textSecondary} />
          <TextInput
            value={searchQuery}
            onChangeText={handleSearchChange}
            onFocus={() => setIsSearchFocused(true)}
            placeholder="Search society, building, or area ..."
            placeholderTextColor="#8C9389"
            style={styles.searchInput}
            clearButtonMode="while-editing"
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => handleSearchChange('')} hitSlop={8}>
              <AppIcon name="x" size={16} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>

        {/* Autocomplete Dropdown Suggestions */}
        {isSearchFocused && searchResults.length > 0 && (
          <View style={styles.searchResultsDropdown}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              style={{ maxHeight: 210 }}
            >
              {searchResults.map((item, idx) => (
                <Pressable
                  key={item.id || idx}
                  onPress={() => handleSelectSearchResult(item)}
                  style={({ pressed }) => [
                    styles.searchResultRow,
                    pressed && { backgroundColor: '#F3F5EE' },
                  ]}
                >
                  <View style={styles.searchPinIcon}>
                    <AppIcon name="map-pin" size={14} color={colors.primary} />
                  </View>
                  <View style={styles.searchResultTextWrap}>
                    <AppText variant="bodySmall" weight="bold" color={colors.textPrimary}>
                      {item.label}
                    </AppText>
                    <AppText variant="tiny" color={colors.textSecondary} numberOfLines={1}>
                      {item.addressLine || item.area}
                    </AppText>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      {/* Real High-Precision Interactive Map */}
      <View style={styles.mapCanvas}>
        <LocationMapPicker
          latitude={latitude}
          longitude={longitude}
          zoom={18.5}
          userGps={userGps}
          zones={activeZones}
          onLocationChange={handleLocationChange}
          onDragStateChange={setIsMapDragging}
          onRecenterGps={handleRecenterCurrentGps}
          isResolving={isResolving}
          tooltipTitle="Order will be delivered here"
          tooltipSubtitle="Place the pin at your exact location"
        />
        {gpsNotice && gpsNoticeFor(gpsNotice) && (
          <View style={styles.gpsNotice} accessibilityLiveRegion="polite">
            <View style={{ flex: 1 }}>
              <AppText variant="caption" weight="bold" color={colors.textPrimary}>
                {gpsNoticeFor(gpsNotice).title}
              </AppText>
              <AppText variant="tiny" color={colors.textSecondary}>
                {gpsNoticeFor(gpsNotice).body}
              </AppText>
            </View>
            {gpsNoticeFor(gpsNotice).action === 'settings' && Platform.OS !== 'web' && (
              <Pressable onPress={() => Linking.openSettings?.()} hitSlop={8} style={styles.gpsNoticeAction}>
                <AppText variant="caption" weight="bold" color={colors.primary}>
                  Settings
                </AppText>
              </Pressable>
            )}
            <Pressable onPress={() => setGpsNotice(null)} hitSlop={10} accessibilityLabel="Dismiss">
              <AppIcon name="x" size={14} color={colors.textSecondary} />
            </Pressable>
          </View>
        )}
      </View>

      {/* Coverage Notice if Outside Radius */}
      {!zoneStatus.isServiceable && (
        <View style={styles.uncoveredBanner}>
          <AppIcon name="map-pin" size={16} color={colors.primary} />
          <View style={{ flex: 1, marginLeft: 8 }}>
            <AppText variant="caption" weight="bold" color={colors.primary}>
              {"We don't deliver here yet"}
            </AppText>
            <AppText variant="tiny" color={colors.textSecondary}>
              {params.fromAddressEdit === 'true'
                ? 'Choose a spot inside an active delivery radius to save this delivery address.'
                : 'Confirm this spot to request a Macra Pod in your neighbourhood.'}
            </AppText>
          </View>
        </View>
      )}

      {/* Pinned Location Bottom Card */}
      <View style={styles.bottomCard}>
        {isResolving && <View style={styles.loadingLine} pointerEvents="none" />}
        <View style={styles.dragPill} />

        <View style={styles.addressInfoRow}>
          <View
            style={[
              styles.spotIconCircle,
              !zoneStatus.isServiceable && styles.spotIconCircleUncovered,
            ]}
          >
            <AppIcon
              name={zoneStatus.isServiceable ? 'map-pin' : 'alert'}
              size={20}
              color={zoneStatus.isServiceable ? colors.primary : '#DC2626'}
            />
          </View>
          <View style={styles.addressTextContent}>
            <View style={styles.areaTitleRow}>
              <AppText variant="body" weight="heavy" color={colors.forestGreen}>
                {resolvedAddress.area || 'Selected location'}
              </AppText>
              {isResolving && <ActivityIndicator size="small" color={colors.primary} />}
            </View>
            <AppText variant="caption" color={colors.textPrimary} numberOfLines={2}>
              {resolvedAddress.street}
            </AppText>
            <AppText variant="tiny" color={colors.textMuted}>
              {resolvedAddress.city} • PIN: {resolvedAddress.pincode}
            </AppText>
          </View>
        </View>

        {/* Assigned Kitchen Pill */}
        {zoneStatus.isServiceable && zoneStatus.kitchenName && (
          <View style={styles.kitchenBadgeRow}>
            <AppIcon name="check" size={12} color="#16A34A" />
            <AppText variant="tiny" color="#15803D" style={{ marginLeft: 5 }}>
              Fulfilled by <AppText variant="tiny" weight="bold" color="#15803D">{zoneStatus.kitchenName}</AppText>
              {zoneStatus.etaMinutes != null ? ` • ~${zoneStatus.etaMinutes} mins` : ''}
            </AppText>
          </View>
        )}

        <View style={styles.ctaRow}>
          <PrimaryButton
            title={
              isResolving
                ? 'Locating Doorstep...'
                : !zoneStatus.isServiceable
                ? params.fromAddressEdit === 'true'
                  ? "Can't Save Outside Zone"
                  : 'Continue with Selected Area'
                : 'Confirm Delivery Spot'
            }
            onPress={handleConfirmPin}
            disabled={isConfirmDisabled}
            size="large"
            style={[styles.confirmBtn, isConfirmDisabled && styles.confirmBtnDisabled]}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  loadingLine: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.primary,
    opacity: 0.55,
  },
  gpsNotice: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    zIndex: 20,
    elevation: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  gpsNoticeAction: {
    marginHorizontal: 10,
  },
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
  searchBarWrapper: {
    paddingHorizontal: 16,
    paddingTop: 2,
    paddingBottom: 10,
    backgroundColor: colors.background,
    zIndex: 25,
    position: 'relative',
  },
  searchBarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 6,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    ...fontStyle('caption', 400),
    color: colors.textPrimary,
  },
  searchResultsDropdown: {
    position: 'absolute',
    top: '100%',
    left: 16,
    right: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#E8ECEF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 8,
    overflow: 'hidden',
    zIndex: 40,
  },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: '#EEF2F6',
  },
  searchPinIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFEBF3',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  searchResultTextWrap: {
    flex: 1,
  },
  mapCanvas: {
    flex: 1,
    backgroundColor: '#E8ECEF',
    position: 'relative',
    overflow: 'hidden',
  },
  uncoveredBanner: {
    position: 'absolute',
    bottom: 185,
    left: 16,
    right: 16,
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 4,
  },
  bottomCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 8,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    borderTopWidth: 1,
    borderTopColor: '#EBEFEB',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 10,
    zIndex: 20,
  },
  dragPill: {
    width: 36,
    height: 4,
    backgroundColor: '#D1D5DB',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  addressInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  spotIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFEBF3',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  spotIconCircleUncovered: {
    backgroundColor: '#FEE2E2',
  },
  addressTextContent: {
    flex: 1,
  },
  areaTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  kitchenBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  ctaRow: {
    marginTop: 4,
  },
  confirmBtn: {
    width: '100%',
  },
  confirmBtnDisabled: {
    opacity: 0.55,
  },
});
