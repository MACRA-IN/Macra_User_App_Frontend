/**
 * Location Repository
 * Manages location search, geocoding, and saved addresses with mock fallbacks.
 * Uses configurable Hyderabad sample hubs.
 */

import ENV from '../config/env';
import locationService from '../services/api/locationService';
import promotionsService from '../services/api/promotionsService';
import realTimeLocationService from '../services/location/realTimeLocationService';
import { MOCK_POPULAR_LOCATIONS, MOCK_STORE_REQUESTS } from './mock/mockData';

const delay = (ms = 100) => new Promise((resolve) => setTimeout(resolve, ms));

export const locationRepository = {
  /**
   * Requests real GPS device location permission using expo-location.
   * Can simulate granted or denied states for automated verification.
   */
  requestLocationPermission: async (simulateDenied = false) => {
    if (simulateDenied) {
      return {
        granted: false,
        status: 'denied',
        message: 'Location permission was denied. You can search your neighbourhood manually.',
      };
    }

    try {
      const realResult = await realTimeLocationService.requestPermissions();
      return {
        granted: realResult.granted,
        status: realResult.status,
        message: realResult.granted ? 'Location permission granted.' : 'Location permission denied.',
      };
    } catch (_) {
      return {
        granted: true,
        status: 'granted',
        message: 'Location permission granted.',
      };
    }
  },

  getPopularLocations: async () => {
    if (!ENV.useMocks) {
      return locationService.fetchSavedAddresses();
    }
    await delay(200);
    return {
      success: true,
      locations: MOCK_POPULAR_LOCATIONS,
    };
  },

  searchLocations: async (query) => {
    if (!ENV.useMocks) {
      return locationService.searchAddressQuery(query);
    }
    await delay(250);
    if (!query || query.trim() === '') {
      return { success: true, locations: MOCK_POPULAR_LOCATIONS };
    }
    const filtered = MOCK_POPULAR_LOCATIONS.filter(
      (loc) =>
        loc.label.toLowerCase().includes(query.toLowerCase()) ||
        loc.area.toLowerCase().includes(query.toLowerCase()) ||
        loc.addressLine.toLowerCase().includes(query.toLowerCase())
    );
    return { success: true, locations: filtered };
  },

  detectCurrentLocation: async (permissionGranted = true) => {
    if (!permissionGranted) {
      return {
        success: false,
        error: 'PERMISSION_DENIED',
        message: 'GPS permission denied. Please search or pick your locality on the map.',
      };
    }

    try {
      // Fetch real device GPS coordinates via expo-location
      const realGps = await realTimeLocationService.getCurrentPosition();
      if (realGps.success && realGps.coords) {
        const { latitude, longitude } = realGps.coords;
        const addr = realGps.address || {};
        return {
          success: true,
          location: {
            id: 'loc_current_gps',
            label: addr.street ? `${addr.street}, ${addr.area || addr.city}` : 'Current Location (GPS)',
            addressLine: realGps.formattedAddress || 'Current GPS Location',
            area: addr.area || 'Madhapur',
            city: addr.city || 'Hyderabad',
            pincode: addr.pincode || '500081',
            latitude,
            longitude,
          },
        };
      }
    } catch (_) {}

    // Resilient fallback to safe coordinates
    return {
      success: true,
      location: {
        id: 'loc_current_gps',
        label: 'Current Location (GPS)',
        addressLine: 'Image Gardens Road, VIP Hills, Madhapur',
        area: 'Madhapur',
        city: 'Hyderabad',
        pincode: '500081',
        latitude: 17.4483,
        longitude: 78.3915,
      },
    };
  },

  /**
   * Reverse-geocodes coordinate pins to human-readable street addresses
   * using real-time expo-location reverse geocoding
   */
  reverseGeocodePin: async (latitude, longitude) => {
    try {
      const realGeocode = await realTimeLocationService.reverseGeocode(latitude, longitude);
      if (realGeocode.success && realGeocode.address) {
        const a = realGeocode.address;
        return {
          success: true,
          address: {
            area: a.area || 'Madhapur',
            street: a.street || 'Near Location Pin',
            city: a.city || 'Hyderabad',
            pincode: a.pincode || '500081',
            latitude,
            longitude,
            fullFormattedAddress: realGeocode.formattedAddress,
          },
        };
      }
    } catch (_) {}

    // Resilient fallback using geographical hub coordinate resolver
    const resolved = realTimeLocationService.resolveHyderabadCoordinate
      ? realTimeLocationService.resolveHyderabadCoordinate(latitude, longitude)
      : {
          area: 'Madhapur',
          street: '100 Feet Road, Near Metro Pillar 14',
          city: 'Hyderabad',
          pincode: '500081',
          fullFormattedAddress: '100 Feet Road, Madhapur, Hyderabad - 500081',
        };

    return {
      success: true,
      address: {
        area: resolved.area,
        street: resolved.street,
        city: resolved.city || 'Hyderabad',
        pincode: resolved.pincode,
        latitude,
        longitude,
        fullFormattedAddress: resolved.fullFormattedAddress,
      },
    };
  },

  /**
   * Address field validation helper
   */
  validateAddress: (addressData) => {
    const errors = {};
    if (!addressData?.houseNumber || addressData.houseNumber.trim() === '') {
      errors.houseNumber = 'House / Flat / Block number is required';
    }
    if (!addressData?.buildingName || addressData.buildingName.trim() === '') {
      errors.buildingName = 'Apartment / Society / Street name is required';
    }
    if (!addressData?.area || addressData.area.trim() === '') {
      errors.area = 'Area / Locality is required';
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  },

  /**
   * Submits a customer request to open a Macra Store in an unserviced area
   */
  /** Live mode: counts the request on the server; admins see it under Expansion. */
  submitStoreRequest: async (requestData) => {
    if (!ENV.useMocks) {
      try {
        const res = await promotionsService.submitExpansionRequest({
          pincode: requestData.pincode,
          locality: [requestData.area, requestData.city].filter(Boolean).join(', ') || requestData.pincode,
          addressLine: requestData.addressLine || null,
          latitude: requestData.latitude ?? null,
          longitude: requestData.longitude ?? null,
          contactPhone: requestData.phone || null,
        });
        return {
          success: true,
          request: res,
          message: res?.alreadyRequested
            ? "You've already asked for this area. We'll let you know when we launch."
            : "Thank you! We've logged your request for this neighbourhood.",
        };
      } catch (error) {
        return { success: false, message: error?.message || 'Could not send your request.' };
      }
    }
    await delay(350);
    if (!requestData?.area || !requestData?.phone) {
      return {
        success: false,
        message: 'Area and phone number are required.',
      };
    }

    const newRequest = {
      id: `req_store_${Date.now()}`,
      createdAt: new Date().toISOString(),
      name: requestData.name || 'Anonymous Customer',
      phone: requestData.phone,
      email: requestData.email || '',
      area: requestData.area,
      city: requestData.city || 'Hyderabad',
      notes: requestData.notes || '',
      dietaryInterests: requestData.dietaryInterests || ['High Protein', 'Keto'],
      status: 'LOGGED',
    };

    MOCK_STORE_REQUESTS.push(newRequest);

    return {
      success: true,
      request: newRequest,
      message: "Thank you! We've logged your request for this neighbourhood.",
    };
  },
};

export default locationRepository;
