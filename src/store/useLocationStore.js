/**
 * Zustand Location Store
 * Manages live GPS coordinates, accuracy tracking, permissions state,
 * reverse-geocoded addresses, and background acquisition.
 *
 * Designed to provide sub-second instant location access across all screens
 * (Splash -> Location Gate -> Login/OTP -> Home) without UI freezing or tile buffering.
 */

import { create } from 'zustand';
import * as Location from 'expo-location';
import { Platform } from 'react-native';
import realTimeLocationService from '../services/location/realTimeLocationService';

// Coordinate rounding cache (5 decimal places ~ 1.1 meters precision)
const geocodeCache = new Map();
function getCacheKey(lat, lng) {
  return `${Number(lat).toFixed(5)},${Number(lng).toFixed(5)}`;
}

export const useLocationStore = create((set, get) => ({
  // Permission & Gate state
  permissionStatus: 'undetermined', // 'undetermined' | 'granted' | 'approximate' | 'denied' | 'blocked'
  hasCompletedGate: false,
  isGpsOff: false,

  // Live Location Data
  liveLocation: null, // { latitude, longitude, accuracy, altitude, timestamp }
  cachedLocation: null, // Instant placeholder from getLastKnownPosition
  resolvedAddress: null, // { street, area, city, pincode, state, formattedAddress }

  // Acquisition status
  isAcquiring: false,
  accuracyMeters: null,
  lastAcquiredAt: null,
  error: null,

  // Active watcher reference for singleton cleanup
  _activeWatcher: null,

  // Setters
  setPermissionStatus: (status) => set({ permissionStatus: status }),
  setHasCompletedGate: (completed) => set({ hasCompletedGate: Boolean(completed) }),
  setIsGpsOff: (isOff) => set({ isGpsOff: Boolean(isOff) }),
  setLiveLocation: (location) =>
    set({
      liveLocation: location,
      accuracyMeters: location?.accuracy || null,
      lastAcquiredAt: Date.now(),
      error: null,
    }),
  setCachedLocation: (cached) => set({ cachedLocation: cached }),
  setResolvedAddress: (address) => set({ resolvedAddress: address }),

  /**
   * Quick check on app startup:
   * Checks whether permission is already granted and loads cached position.
   * Never prompts the user (silent).
   */
  checkStartupPermission: async () => {
    try {
      let servicesEnabled = true;
      try {
        if (Location.hasServicesEnabledAsync) {
          servicesEnabled = await Location.hasServicesEnabledAsync();
        }
      } catch (_) {}

      const perm = await Location.getForegroundPermissionsAsync();
      const isGranted = perm.status === 'granted' && servicesEnabled;

      let status = 'undetermined';
      if (perm.status === 'granted') {
        if (Platform.OS === 'android' && perm.android?.accuracy === 'coarse') {
          status = 'approximate';
        } else {
          status = 'granted';
        }
      } else if (perm.status === 'denied') {
        status = perm.canAskAgain ? 'denied' : 'blocked';
      }

      set({
        permissionStatus: status,
        isGpsOff: !servicesEnabled,
        hasCompletedGate: isGranted,
      });

      // Quick read last known position as instant placeholder (0ms latency)
      if (isGranted && Location.getLastKnownPositionAsync) {
        try {
          const cached = await Location.getLastKnownPositionAsync({ maxAge: 60000 });
          if (cached && cached.coords) {
            set({
              cachedLocation: {
                latitude: cached.coords.latitude,
                longitude: cached.coords.longitude,
                accuracy: cached.coords.accuracy,
                timestamp: cached.timestamp || Date.now(),
              },
            });
          }
        } catch (_) {}
      }

      return { isGranted, status, servicesEnabled };
    } catch (e) {
      return { isGranted: false, status: 'undetermined', servicesEnabled: false };
    }
  },

  /**
   * Reverse-geocodes with 5-decimal caching to avoid repetitive API hits.
   */
  reverseGeocodeWithCache: async (latitude, longitude) => {
    if (!latitude || !longitude) return null;
    const cacheKey = getCacheKey(latitude, longitude);

    if (geocodeCache.has(cacheKey)) {
      const cached = geocodeCache.get(cacheKey);
      set({ resolvedAddress: cached });
      return cached;
    }

    try {
      const res = await realTimeLocationService.reverseGeocode(latitude, longitude);
      if (res?.success && res.address) {
        const addr = {
          street: res.address.street || '',
          area: res.address.area || 'Hyderabad',
          city: res.address.city || 'Hyderabad',
          pincode: res.address.pincode || '',
          state: res.address.state || 'Telangana',
          formattedAddress: res.formattedAddress || `${res.address.area}, Hyderabad`,
        };
        geocodeCache.set(cacheKey, addr);
        set({ resolvedAddress: addr });
        return addr;
      }
    } catch (err) {
      console.warn('[LocationStore] Geocode error:', err?.message);
    }
    return null;
  },

  /**
   * Start background GPS acquisition:
   * 1. Reads last-known position immediately as instant placeholder.
   * 2. Starts a single high-accuracy watcher with distanceInterval/timeInterval.
   * 3. Stops immediately once accuracy <= 30m is achieved or after 12s timeout.
   * 4. Updates liveLocation and reverse-geocodes in background.
   */
  startBackgroundAcquisition: async (options = {}) => {
    const state = get();
    if (state.isAcquiring) return; // Deduplicate concurrent calls

    set({ isAcquiring: true, error: null });

    // Step 1: Read last-known position instantly
    try {
      if (Location.getLastKnownPositionAsync) {
        const cached = await Location.getLastKnownPositionAsync({ maxAge: 30000 });
        if (cached && cached.coords) {
          const loc = {
            latitude: cached.coords.latitude,
            longitude: cached.coords.longitude,
            accuracy: cached.coords.accuracy,
            altitude: cached.coords.altitude,
            timestamp: cached.timestamp || Date.now(),
          };
          set({ cachedLocation: loc });

          // If fresh (<30s) and accurate (<= 30m), apply directly
          const age = Date.now() - (cached.timestamp || Date.now());
          if (age <= 30000 && cached.coords.accuracy && cached.coords.accuracy <= 30) {
            set({ liveLocation: loc, accuracyMeters: cached.coords.accuracy });
            get().reverseGeocodeWithCache(loc.latitude, loc.longitude);
          }
        }
      }
    } catch (_) {}

    // Step 2: Ensure single active watcher
    if (state._activeWatcher && state._activeWatcher.remove) {
      try {
        state._activeWatcher.remove();
      } catch (_) {}
    }

    let isDone = false;
    let bestReading = null;

    const stopAcquisition = () => {
      if (isDone) return;
      isDone = true;
      const current = get();
      if (current._activeWatcher && current._activeWatcher.remove) {
        try {
          current._activeWatcher.remove();
        } catch (_) {}
      }
      set({ _activeWatcher: null, isAcquiring: false });
    };

    // Watchdog timeout: 12 seconds
    const timeoutTimer = setTimeout(() => {
      if (!isDone) {
        if (bestReading && bestReading.coords) {
          const finalLoc = {
            latitude: bestReading.coords.latitude,
            longitude: bestReading.coords.longitude,
            accuracy: bestReading.coords.accuracy,
            altitude: bestReading.coords.altitude,
            timestamp: Date.now(),
          };
          set({ liveLocation: finalLoc, accuracyMeters: finalLoc.accuracy });
          get().reverseGeocodeWithCache(finalLoc.latitude, finalLoc.longitude);
        }
        stopAcquisition();
      }
    }, options.timeoutMs || 12000);

    try {
      const accuracyMode =
        Location.Accuracy?.BestForNavigation ?? Location.Accuracy?.Highest ?? 5;

      const watcher = await Location.watchPositionAsync(
        {
          accuracy: accuracyMode,
          distanceInterval: 1,
          timeInterval: 1000,
        },
        (pos) => {
          if (isDone || !pos || !pos.coords) return;

          const currentAcc = pos.coords.accuracy || 100;
          if (!bestReading || currentAcc < (bestReading.coords.accuracy || 9999)) {
            bestReading = pos;
          }

          const currentLoc = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: currentAcc,
            altitude: pos.coords.altitude,
            timestamp: Date.now(),
          };

          set({
            liveLocation: currentLoc,
            accuracyMeters: currentAcc,
          });

          // Early exit if accuracy <= 30m reached!
          if (currentAcc <= 30) {
            clearTimeout(timeoutTimer);
            get().reverseGeocodeWithCache(currentLoc.latitude, currentLoc.longitude);
            stopAcquisition();
          }
        }
      );

      set({ _activeWatcher: watcher });
    } catch (err) {
      clearTimeout(timeoutTimer);
      stopAcquisition();
      set({ error: err?.message || 'Failed to acquire location' });
    }
  },

  /**
   * Return fresh or cached location within maxAge (default 30 seconds).
   * Triggers background refresh if stale.
   */
  getFreshOrCachedLocation: (maxAgeMs = 30000) => {
    const { liveLocation, cachedLocation, lastAcquiredAt } = get();
    const now = Date.now();

    if (liveLocation && lastAcquiredAt && now - lastAcquiredAt <= maxAgeMs) {
      return liveLocation;
    }

    // Stale or missing: trigger background acquisition
    get().startBackgroundAcquisition();
    return liveLocation || cachedLocation || null;
  },
}));

export default useLocationStore;
