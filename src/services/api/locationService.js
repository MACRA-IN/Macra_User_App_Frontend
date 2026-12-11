/**
 * Location API Service Abstraction
 * Handles address lookups, reverse geocoding, and saved delivery addresses.
 */

import apiClient from './apiClient';

export const locationService = {
  fetchSavedAddresses: () => {
    return apiClient.get('/users/me/addresses');
  },

  searchAddressQuery: (query, coords = null) => {
    const params = { query };
    if (coords?.latitude != null && coords?.longitude != null) {
      params.lat = coords.latitude;
      params.lng = coords.longitude;
    }
    return apiClient.get('/geo/search', { params });
  },

  reverseGeocode: (latitude, longitude) => {
    return apiClient.get('/geo/reverse', { params: { lat: latitude, lng: longitude } });
  },

  saveAddress: (addressPayload) => {
    return apiClient.post('/users/me/addresses', addressPayload);
  },
};

export default locationService;

