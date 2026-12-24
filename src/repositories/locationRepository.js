/**
 * Location Repository
 * Manages location permissions, GPS acquisition, geo search/reverse-geocode, and expansion requests.
 */

import locationService from '../services/api/locationService';
import promotionsService from '../services/api/promotionsService';
import realTimeLocationService from '../services/location/realTimeLocationService';
import addressRepository from './addressRepository';

export const locationRepository = {
  requestLocationPermission: async () => {
    const realResult = await realTimeLocationService.requestPermissions();
    return {
      granted: realResult.granted,
      status: realResult.status,
      message: realResult.granted
        ? 'Location permission granted.'
        : 'Location permission was denied. You can search your neighbourhood manually.',
    };
  },

  getPopularLocations: async () => {
    try {
      const addresses = await addressRepository.getAddresses();
      return { success: true, locations: addresses };
    } catch {
      return { success: true, locations: [] };
    }
  },

  searchLocations: async (query, { coords = null, signal } = {}) => {
    if (!query || query.trim() === '') {
      return { success: true, locations: [] };
    }
    const res = await locationService.searchAddressQuery(query.trim(), coords, { signal });
    const locations = Array.isArray(res?.locations)
      ? res.locations
      : Array.isArray(res?.results)
      ? res.results
      : Array.isArray(res?.data)
      ? res.data
      : [];
    return { success: true, locations };
  },

  detectCurrentLocation: async (permissionGranted = true) => {
    if (!permissionGranted) {
      return {
        success: false,
        error: 'PERMISSION_DENIED',
        message: 'GPS permission denied. Please search or pick your locality on the map.',
      };
    }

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
          area: addr.area || '',
          city: addr.city || 'Hyderabad',
          pincode: addr.pincode || '',
          latitude,
          longitude,
        },
      };
    }

    return {
      success: false,
      error: realGps.error || 'GPS_UNAVAILABLE',
      message: realGps.message || 'Unable to acquire current location. Please search your area manually.',
    };
  },

  // signal: AbortController signal. An aborted lookup returns { aborted: true } and
  // never falls back to the device geocoder.
  reverseGeocodePin: async (latitude, longitude, { signal } = {}) => {
    try {
      const apiGeo = await locationService.reverseGeocode(latitude, longitude, { signal });
      const a = apiGeo?.address || apiGeo;
      if (a && (a.area || a.formattedAddress || a.displayName)) {
        return {
          success: true,
          address: {
            area: a.area || a.locality || a.suburb || '',
            street: a.street || a.road || '',
            city: a.city || '',
            pincode: a.pincode || a.postalCode || '',
            latitude,
            longitude,
            fullFormattedAddress: a.fullFormattedAddress || a.formattedAddress || a.displayName || '',
          },
        };
      }
    } catch {
      // Fall through to device reverse-geocode
    }
    if (signal?.aborted) return { success: false, aborted: true };

    const realGeocode = await realTimeLocationService.reverseGeocode(latitude, longitude);
    if (signal?.aborted) return { success: false, aborted: true };
    if (realGeocode?.success && realGeocode.address) {
      const a = realGeocode.address;
      return {
        success: true,
        address: {
          area: a.area || '',
          street: a.street || '',
          city: a.city || '',
          pincode: a.pincode || '',
          latitude,
          longitude,
          fullFormattedAddress: realGeocode.formattedAddress || '',
        },
      };
    }

    return {
      success: false,
      address: {
        area: '',
        street: '',
        city: 'Hyderabad',
        pincode: '',
        latitude,
        longitude,
        fullFormattedAddress: '',
      },
    };
  },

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

  checkExpansionStatus: async (location) => {
    try {
      const res = await promotionsService.checkExpansionStatus({
        ...(location?.pincode ? { pincode: String(location.pincode).trim() } : {}),
        ...(location?.addressLine || location?.formattedAddress
          ? { addressLine: location.addressLine || location.formattedAddress }
          : {}),
        ...(location?.latitude != null ? { lat: location.latitude } : {}),
        ...(location?.longitude != null ? { lng: location.longitude } : {}),
      });
      return {
        alreadyRequested: Boolean(res?.alreadyRequested),
        status: res?.status || null,
        requestCount: res?.requestCount ?? 0,
        pincode: res?.pincode || null,
        locality: res?.locality || null,
      };
    } catch {
      return { alreadyRequested: false, status: null, requestCount: 0 };
    }
  },

  submitStoreRequest: async (requestData) => {
    try {
      const res = await promotionsService.submitExpansionRequest({
        ...(requestData.pincode ? { pincode: String(requestData.pincode).trim() } : {}),
        locality: requestData.area || requestData.city || requestData.pincode || 'Selected area',
        city: requestData.city || null,
        state: requestData.state || null,
        addressLine: requestData.addressLine || null,
        latitude: requestData.latitude ?? null,
        longitude: requestData.longitude ?? null,
        contactPhone: requestData.phone || null,
        notifyOnLaunch: requestData.notifyOnLaunch !== false,
        notes: requestData.notes || null,
      });
      return {
        success: true,
        alreadyRequested: Boolean(res?.alreadyRequested),
        request: res,
        message: res?.alreadyRequested
          ? "You've already asked for this area. We'll let you know when we launch."
          : "Thank you! We've logged your request for this neighbourhood.",
      };
    } catch (error) {
      return { success: false, message: error?.message || 'Could not send your request.' };
    }
  },
};

export default locationRepository;
