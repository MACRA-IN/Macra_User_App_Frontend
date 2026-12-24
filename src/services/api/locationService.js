/**
 * Location API Service Abstraction
 * Handles address lookups, reverse geocoding, and saved delivery addresses.
 */

import apiClient from './apiClient';

export const locationService = {
  fetchSavedAddresses: () => {
    return apiClient.get('/users/me/addresses');
  },

  // signal: AbortController signal; a cancellable request skips the GET de-duplication
  // so aborting it can never cancel another caller's identical request.
  searchAddressQuery: (query, coords = null, { signal, sessionToken } = {}) => {
    const params = { query };
    if (sessionToken) params.sessionToken = sessionToken;
    if (coords?.latitude != null && coords?.longitude != null) {
      params.lat = coords.latitude;
      params.lng = coords.longitude;
    }
    return apiClient.get('/geo/search', { params, ...(signal ? { signal, skipDedupe: true } : {}) });
  },

  /** Coordinates and address of a picked search suggestion: { place }. */
  placeDetails: (placeId, { sessionToken } = {}) => {
    return apiClient.get(`/geo/place/${encodeURIComponent(placeId)}`, {
      params: sessionToken ? { sessionToken } : {},
    });
  },

  reverseGeocode: (latitude, longitude, { signal } = {}) => {
    return apiClient.get('/geo/reverse', {
      params: { lat: latitude, lng: longitude },
      ...(signal ? { signal, skipDedupe: true } : {}),
    });
  },

  saveAddress: (addressPayload) => {
    return apiClient.post('/users/me/addresses', addressPayload);
  },
};

export default locationService;

