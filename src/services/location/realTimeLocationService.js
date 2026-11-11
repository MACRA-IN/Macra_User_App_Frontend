/**
 * Real-Time Location Service
 * Full-fidelity GPS and reverse-geocoding service for iOS, Android, and Web.
 * Interfaces directly with device hardware sensors via expo-location.
 */

import * as Location from 'expo-location';
import { Platform } from 'react-native';

export const realTimeLocationService = {
  /**
   * Request device foreground GPS permissions.
   * Returns permission status object { granted, status, canAskAgain }
   */
  requestPermissions: async () => {
    try {
      const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
      return {
        granted: status === 'granted',
        status,
        canAskAgain,
      };
    } catch (error) {
      console.warn('[LocationService] Permission request error:', error?.message);
      return {
        granted: false,
        status: 'denied',
        error: error?.message,
      };
    }
  },

  /**
   * Check current device permission state without prompting the user.
   */
  checkPermissions: async () => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      return {
        granted: status === 'granted',
        status,
      };
    } catch (error) {
      return { granted: false, status: 'unknown' };
    }
  },

  /**
   * Acquire live GPS coordinates from the device hardware.
   * Falls back gracefully if permissions are denied or GPS is unavailable.
   */
  getCurrentPosition: async (options = {}) => {
    try {
      const perm = await realTimeLocationService.requestPermissions();
      if (!perm.granted) {
        return {
          success: false,
          error: 'PERMISSION_DENIED',
          message: 'Location permission was denied. Please allow location access or choose manually.',
        };
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy?.High ?? 4,
        timeInterval: 5000,
        ...options,
      });

      const { latitude, longitude, altitude, accuracy, speed } = position.coords;

      // Reverse geocode the acquired real coordinates to street address
      const geocodeResult = await realTimeLocationService.reverseGeocode(latitude, longitude);

      return {
        success: true,
        coords: { latitude, longitude, altitude, accuracy, speed },
        address: geocodeResult.address || null,
        formattedAddress: geocodeResult.formattedAddress || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
        raw: position,
      };
    } catch (error) {
      console.warn('[LocationService] getCurrentPosition error:', error?.message);
      return {
        success: false,
        error: error?.code || 'GPS_ERROR',
        message: error?.message || 'Unable to retrieve current location from device.',
      };
    }
  },

  /**
   * Reverse-geocodes coordinate pair (latitude, longitude) to street, neighbourhood, city, postal code.
   */
  reverseGeocode: async (latitude, longitude) => {
    try {
      const results = await Location.reverseGeocodeAsync({ latitude, longitude });

      if (!results || results.length === 0) {
        return {
          success: false,
          formattedAddress: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
        };
      }

      const item = results[0];
      const street = item.street || item.name || '';
      const area = item.district || item.subregion || item.city || '';
      const city = item.city || item.region || 'Hyderabad';
      const pincode = item.postalCode || '';
      const state = item.region || '';
      const country = item.country || 'India';

      const parts = [street, area, city, pincode].filter(Boolean);
      const formattedAddress = parts.join(', ');

      return {
        success: true,
        address: {
          street,
          area,
          city,
          pincode,
          state,
          country,
          latitude,
          longitude,
        },
        formattedAddress,
      };
    } catch (error) {
      console.warn('[LocationService] Reverse geocode error:', error?.message);
      return {
        success: false,
        formattedAddress: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
      };
    }
  },

  /**
   * Subscribes to continuous live location updates (for real-time order tracking / delivery).
   */
  watchPosition: async (onUpdate, options = {}) => {
    try {
      const perm = await realTimeLocationService.requestPermissions();
      if (!perm.granted) {
        return null;
      }

      return await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy?.High ?? 4,
          distanceInterval: 10, // Update every 10 meters
          timeInterval: 3000,
          ...options,
        },
        (location) => {
          onUpdate?.(location.coords);
        }
      );
    } catch (error) {
      console.warn('[LocationService] watchPosition error:', error?.message);
      return null;
    }
  },
};

export default realTimeLocationService;

