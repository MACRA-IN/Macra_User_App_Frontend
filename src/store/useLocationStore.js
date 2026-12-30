/**
 * Zustand Location Store
 * Manages two distinct location concepts:
 * 1. DEVICE LOCATION: Live hardware GPS fix of where the phone physically is (silently refreshed).
 * 2. DELIVERY LOCATION: Where the order will be delivered (saved address, searched place, or device location).
 *
 * Rules:
 * - Home, menu, cart, checkout, serviceability, ETA, and kitchen assignment use DELIVERY LOCATION.
 * - Silent GPS refresh updates DEVICE LOCATION, and ONLY updates DELIVERY LOCATION if source === 'device'.
 * - If delivery location source is 'saved' or 'searched', GPS refresh NEVER overwrites it.
 * - Delivery location is persisted so the app reopens with the same choice.
 */

import { create } from 'zustand';
import * as Location from 'expo-location';
import { Platform } from 'react-native';
import realTimeLocationService from '../services/location/realTimeLocationService';
import { distanceMeters } from '../utils/mapGeo';

/** A "current location" delivery spot follows the phone only after it moves this far. */
const DEVICE_DELIVERY_MOVE_METERS = 30;

// In-memory geocode cache (5 decimal places ~ 1.1 meters precision)
const geocodeCache = new Map();
function getCacheKey(lat, lng) {
  return `${Number(lat).toFixed(5)},${Number(lng).toFixed(5)}`;
}

// Local storage key for persisting delivery location
const STORAGE_KEY_DELIVERY = 'macra_delivery_location_v2';

function loadPersistedDeliveryLocation() {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY_DELIVERY);
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      // Never silently show a stale auto-detected/device location across reloads.
      // Only restore an explicit user-chosen saved or searched delivery location.
      if (!parsed || (parsed.source !== 'saved' && parsed.source !== 'searched')) {
        window.localStorage.removeItem(STORAGE_KEY_DELIVERY);
        return null;
      }
      return parsed;
    } catch (_) {}
  }
  return null;
}

function persistDeliveryLocation(loc) {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      if (loc && (loc.source === 'saved' || loc.source === 'searched')) {
        window.localStorage.setItem(STORAGE_KEY_DELIVERY, JSON.stringify(loc));
      } else {
        window.localStorage.removeItem(STORAGE_KEY_DELIVERY);
      }
    } catch (_) {}
  }
}

export const useLocationStore = create((set, get) => ({
  // Permission & Gate State
  permissionStatus: 'undetermined', // 'undetermined' | 'granted' | 'approximate' | 'denied' | 'blocked'
  hasCompletedGate: false,
  isGpsOff: false,

  // A) DEVICE LOCATION (where the phone physically is)
  deviceLocation: null, // { latitude, longitude, accuracy, altitude, timestamp }
  liveLocation: null, // Alias for backward compatibility
  cachedLocation: null, // Instant placeholder from getLastKnownPosition

  // B) DELIVERY LOCATION (where the order will be delivered)
  // source: 'device' | 'saved' | 'searched'
  deliveryLocation: loadPersistedDeliveryLocation(),

  // Resolved address for the device / current pin
  resolvedAddress: null,

  // Delivery Confirm Card state on Home
  isConfirmCardDismissed: false,

  // Pending pinned location passed back from /location-pin to /address-edit across Web & Native
  pendingPinnedLocation: null,
  setPendingPinnedLocation: (pin) => set({ pendingPinnedLocation: pin }),
  clearPendingPinnedLocation: () => set({ pendingPinnedLocation: null }),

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
  setCachedLocation: (cached) => set({ cachedLocation: cached }),
  setResolvedAddress: (address) => set({ resolvedAddress: address }),
  dismissConfirmCard: () => set({ isConfirmCardDismissed: true }),
  resetConfirmCard: () => set({ isConfirmCardDismissed: false }),

  /**
   * Updates DEVICE LOCATION.
   * Only propagates to DELIVERY LOCATION if delivery location source === 'device'
   * or delivery location is not yet set.
   */
  setDeviceLocation: (location) => {
    if (!location) return;
    const currentDelivery = get().deliveryLocation;
    // GPS readings jitter by a few metres: only move a "current location" delivery spot when the
    // customer has really moved, else every reading re-geocodes and re-checks the kitchen (Home kept
    // reloading under the pin screen).
    const moved = !currentDelivery
      || currentDelivery.latitude == null
      || distanceMeters(currentDelivery, location) > DEVICE_DELIVERY_MOVE_METERS;
    const shouldSyncDelivery = !currentDelivery || (currentDelivery.source === 'device' && moved);

    set({
      deviceLocation: location,
      liveLocation: location, // keep alias in sync
      accuracyMeters: location?.accuracy || null,
      lastAcquiredAt: Date.now(),
      error: null,
    });

    if (shouldSyncDelivery) {
      // Reverse-geocode and update delivery location
      get().reverseGeocodeWithCache(location.latitude, location.longitude).then((addr) => {
        const area = addr?.area || '';
        const formattedAddress = addr?.formattedAddress || area;
        const updatedDelivery = {
          id: currentDelivery?.id || 'loc_device_' + Date.now(),
          source: 'device',
          latitude: location.latitude,
          longitude: location.longitude,
          area,
          city: addr?.city || '',
          pincode: addr?.pincode || '',
          street: addr?.street || '',
          label: 'Current Location',
          addressLine: formattedAddress,
          formattedAddress,
          accuracyMeters: location.accuracy,
          updatedAt: Date.now(),
        };

        set({ deliveryLocation: updatedDelivery });
        persistDeliveryLocation(updatedDelivery);
      });
    }
  },

  // Alias for backward compatibility
  setLiveLocation: (location) => get().setDeviceLocation(location),

  /**
   * Explicitly sets DELIVERY LOCATION.
   * Source must be 'device' | 'saved' | 'searched'.
   */
  setDeliveryLocation: (location) => {
    if (!location) return;
    const source = location.source || 'searched';
    const normalized = {
      ...location,
      source,
      updatedAt: Date.now(),
    };
    set({ deliveryLocation: normalized, isConfirmCardDismissed: false });
    persistDeliveryLocation(normalized);
  },

  /**
   * Set Delivery Location from a Saved Address
   */
  setDeliveryFromSaved: (savedAddress) => {
    if (!savedAddress) return;
    const lat = Number(savedAddress.latitude ?? savedAddress.lat);
    const lng = Number(savedAddress.longitude ?? savedAddress.lng);
    // Never substitute coordinates: a delivery point without real ones cannot be serviced.
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || savedAddress.latitude == null && savedAddress.lat == null) {
      return false;
    }
    const area = savedAddress.area || '';
    const label = savedAddress.label || 'Saved Address';
    const formattedAddress =
      savedAddress.formattedAddress ||
      `${savedAddress.houseNumber || savedAddress.flat || ''} ${savedAddress.buildingName || savedAddress.building || ''}, ${area}`;

    const newDelivery = {
      id: savedAddress.id || 'loc_saved_' + Date.now(),
      source: 'saved',
      addressId: savedAddress.id,
      label,
      area,
      city: savedAddress.city || '',
      pincode: savedAddress.pincode || '',
      latitude: lat,
      longitude: lng,
      street: savedAddress.landmark || '',
      addressLine: formattedAddress,
      formattedAddress,
      receiverName: savedAddress.receiverName || '',
      receiverPhone: savedAddress.receiverPhone || '',
      isDefault: Boolean(savedAddress.isDefault),
      updatedAt: Date.now(),
    };

    set({ deliveryLocation: newDelivery, isConfirmCardDismissed: true });
    persistDeliveryLocation(newDelivery);
    return true;
  },

  /**
   * Set Delivery Location from Place Search / Pin Confirmation
   */
  setDeliveryFromSearch: (searchResult, addressDetails = {}) => {
    if (!searchResult) return;
    const lat = Number(searchResult.latitude || searchResult.lat);
    const lng = Number(searchResult.longitude || searchResult.lng);
    const area = addressDetails.area || searchResult.area || searchResult.name || '';
    const formattedAddress =
      addressDetails.formattedAddress ||
      searchResult.formattedAddress ||
      searchResult.addressLine ||
      area;

    const newDelivery = {
      id: 'loc_searched_' + Date.now(),
      source: 'searched',
      placeId: searchResult.placeId || searchResult.id,
      label: searchResult.name || area,
      area,
      city: addressDetails.city || searchResult.city || '',
      pincode: addressDetails.pincode || searchResult.pincode || '',
      latitude: lat,
      longitude: lng,
      street: addressDetails.street || '',
      addressLine: formattedAddress,
      formattedAddress,
      receiverName: addressDetails.receiverName || '',
      receiverPhone: addressDetails.receiverPhone || '',
      updatedAt: Date.now(),
    };

    set({ deliveryLocation: newDelivery, isConfirmCardDismissed: true });
    persistDeliveryLocation(newDelivery);
  },

  /**
   * Reset Delivery Location back to current physical device GPS
   */
  resetToCurrentLocation: async () => {
    const { deviceLocation, cachedLocation } = get();
    const loc = deviceLocation || cachedLocation;

    if (loc) {
      const addr = await get().reverseGeocodeWithCache(loc.latitude, loc.longitude);
      const area = addr?.area || '';
      const formattedAddress = addr?.formattedAddress || area;

      const newDelivery = {
        id: 'loc_device_' + Date.now(),
        source: 'device',
        label: 'Current Location',
        area,
        city: addr?.city || '',
        pincode: addr?.pincode || '',
        street: addr?.street || '',
        latitude: loc.latitude,
        longitude: loc.longitude,
        addressLine: formattedAddress,
        formattedAddress,
        accuracyMeters: loc.accuracy,
        updatedAt: Date.now(),
      };

      set({ deliveryLocation: newDelivery, isConfirmCardDismissed: false });
      persistDeliveryLocation(newDelivery);
    } else {
      // Trigger fresh GPS acquisition
      get().startBackgroundAcquisition({ forceSyncDelivery: true });
    }
  },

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
            const loc = {
              latitude: cached.coords.latitude,
              longitude: cached.coords.longitude,
              accuracy: cached.coords.accuracy,
              timestamp: cached.timestamp || Date.now(),
            };
            set({ cachedLocation: loc });

            // If delivery location is not set yet, initialize from cached position
            if (!get().deliveryLocation) {
              get().setDeviceLocation(loc);
            }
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
          area: res.address.area || '',
          city: res.address.city || '',
          pincode: res.address.pincode || '',
          state: res.address.state || '',
          formattedAddress: res.formattedAddress || res.address.area || '',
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
   * 4. Updates deviceLocation and silently refreshes deliveryLocation if source === 'device'.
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

          const age = Date.now() - (cached.timestamp || Date.now());
          if (age <= 30000 && cached.coords.accuracy && cached.coords.accuracy <= 30) {
            get().setDeviceLocation(loc);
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
          get().setDeviceLocation(finalLoc);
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

          get().setDeviceLocation(currentLoc);

          // Early exit if accuracy <= 30m reached!
          if (currentAcc <= 30) {
            clearTimeout(timeoutTimer);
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
    const { deviceLocation, cachedLocation, lastAcquiredAt } = get();
    const now = Date.now();

    if (deviceLocation && lastAcquiredAt && now - lastAcquiredAt <= maxAgeMs) {
      return deviceLocation;
    }

    // Stale or missing: trigger background acquisition
    get().startBackgroundAcquisition();
    return deviceLocation || cachedLocation || null;
  },
}));

export default useLocationStore;
