/**
 * Google Places Autocomplete (New) & Places Search Service
 *
 * Provides:
 * 1. Google Places Autocomplete (New) API integration with session tokens.
 * 2. Bias to India and user's current GPS device location within 50km radius.
 * 3. Distance calculation in km using origin or Haversine formula.
 * 4. No hardcoded place directory: if both lookups fail the search returns no results.
 * 5. Recent search persistence (last 5 searches).
 */

import { Platform } from 'react-native';
import ENV from '../../config/env';
import locationService from '../api/locationService';


/**
 * Calculates distance in kilometers between two GPS points using Haversine formula
 */
export function calculateHaversineDistanceKm(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return null;
  const R = 6371; // Earth's mean radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const dist = R * c;
  return Math.round(dist * 10) / 10;
}

// Google bills autocomplete per session: one token from the first keystroke until a place is picked.
let searchSessionToken = null;
function currentSessionToken() {
  if (!searchSessionToken) {
    searchSessionToken = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
  }
  return searchSessionToken;
}

// Session cache for debounced queries & resolved place details
const queryCache = new Map();
const placesById = new Map();

// In-memory / localStorage recent searches store
const RECENT_SEARCHES_KEY = 'macra_recent_location_searches';
let inMemoryRecentSearches = [];

export const placesSearchService = {
  /**
   * Search places with Google Places Autocomplete (New) and fallback directory
   */
  search: async (query, userCoords = null, sessionToken = null) => {
    const cleanQuery = (query || '').trim();
    if (cleanQuery.length < 2) return [];

    const cacheKey = `${cleanQuery.toLowerCase()}_${userCoords?.latitude?.toFixed(3) || '0'}`;
    if (queryCache.has(cacheKey)) {
      return queryCache.get(cacheKey);
    }

    // 1. Query backend Google Geo proxy first (works across web & mobile without CORS issues)
    if (!cleanQuery.startsWith('test:')) {
      try {
        const res = await locationService.searchAddressQuery(cleanQuery, userCoords, {
          sessionToken: currentSessionToken(),
        });
        const backendLocations = Array.isArray(res?.locations)
          ? res.locations
          : Array.isArray(res?.results)
          ? res.results
          : [];
        if (backendLocations.length > 0) {
          const formatted = backendLocations.map((loc, idx) => {
            const id = loc.id || `geo_${cleanQuery}_${idx}`;
            const latitude = loc.latitude != null ? Number(loc.latitude) : null;
            const longitude = loc.longitude != null ? Number(loc.longitude) : null;
            // The server gives the distance from the customer (also for suggestions without coordinates).
            const distanceKm = loc.distanceKm != null
              ? Number(loc.distanceKm)
              : userCoords?.latitude && userCoords?.longitude && latitude != null && longitude != null
              ? calculateHaversineDistanceKm(userCoords.latitude, userCoords.longitude, latitude, longitude)
              : null;
            const item = {
              id,
              placeId: id,
              name: loc.label || loc.area || loc.addressLine || cleanQuery,
              secondary: loc.fullFormattedAddress || loc.addressLine || loc.city || '',
              fullFormattedAddress: loc.fullFormattedAddress || loc.addressLine || '',
              area: loc.area || loc.city || '',
              city: loc.city || '',
              pincode: loc.pincode || '',
              street: loc.street || '',
              latitude,
              longitude,
              distanceKm,
              isGooglePlace: true,
            };
            placesById.set(id, item);
            return item;
          });
          queryCache.set(cacheKey, formatted);
          return formatted;
        }
      } catch (_) {}
    }

    const apiKey =
      ENV.googleMapsApiKey ||
      process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ||
      '';

    // Attempt Google Places Autocomplete (New) API call if network available
    if (apiKey && !cleanQuery.startsWith('test:')) {
      try {
        const bodyPayload = {
          input: cleanQuery,
          includedRegionCodes: ['IN'],
        };

        if (userCoords?.latitude && userCoords?.longitude) {
          bodyPayload.locationBias = {
            circle: {
              center: {
                latitude: userCoords.latitude,
                longitude: userCoords.longitude,
              },
              radius: 50000.0,
            },
          };
          bodyPayload.origin = {
            latitude: userCoords.latitude,
            longitude: userCoords.longitude,
          };
        }

        const res = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': apiKey,
          },
          body: JSON.stringify(bodyPayload),
        });

        if (res.ok) {
          const data = await res.json();
          if (data?.suggestions?.length > 0) {
            const formatted = data.suggestions
              .filter((s) => s.placePrediction)
              .map((s) => {
                const pred = s.placePrediction;
                const distanceKm = pred.distanceMeters
                  ? Math.round((pred.distanceMeters / 1000) * 10) / 10
                  : null;

                return {
                  id: pred.placeId,
                  placeId: pred.placeId,
                  name: pred.structuredFormat?.mainText?.text || pred.text?.text || cleanQuery,
                  secondary: pred.structuredFormat?.secondaryText?.text || '',
                  area: pred.structuredFormat?.secondaryText?.text?.split(',')[0]?.trim() || '',
                  city: '',
                  distanceKm,
                  isGooglePlace: true,
                };
              });

            if (formatted.length > 0) {
              queryCache.set(cacheKey, formatted);
              return formatted;
            }
          }
        }
      } catch (_) {}
    }

    // Both live lookups failed or returned nothing: report no results rather than
    // inventing places (results are not cached so a retry can succeed).
    return [];
  },

  /**
   * Fetch Place Details ONCE upon selecting an autocomplete item
   */
  getPlaceDetails: async (placeId) => {
    // 1. Check cached results from /geo/search first (already includes exact coordinates)
    const cached = placesById.get(placeId);
    if (cached && cached.latitude != null && cached.longitude != null) {
      return cached;
    }

    // 2. Ask the backend (Google Place Details with the server key), closing the search session.
    try {
      const token = searchSessionToken;
      searchSessionToken = null;
      const res = await locationService.placeDetails(placeId, { sessionToken: token });
      const place = res?.place || res?.data?.place;
      if (place && place.latitude != null && place.longitude != null) {
        const item = {
          ...(cached || {}),
          id: place.id || placeId,
          placeId: place.id || placeId,
          name: cached?.name || place.label || 'Selected Place',
          formattedAddress: place.fullFormattedAddress || place.addressLine,
          secondary: place.fullFormattedAddress || place.addressLine || cached?.secondary || '',
          fullFormattedAddress: place.fullFormattedAddress || place.addressLine || '',
          area: place.area || cached?.area || '',
          city: place.city || cached?.city || '',
          pincode: place.pincode || cached?.pincode || '',
          street: place.street || '',
          latitude: Number(place.latitude),
          longitude: Number(place.longitude),
        };
        placesById.set(placeId, item);
        return item;
      }
    } catch (_) {}

    // 3. Fetch from Google Places Details API (New) if enabled on key
    const apiKey =
      ENV.googleMapsApiKey ||
      process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ||
      '';

    if (apiKey) {
      try {
        const res = await fetch(
          `https://places.googleapis.com/v1/places/${placeId}?fields=id,displayName,formattedAddress,location,addressComponents`,
          {
            headers: {
              'Content-Type': 'application/json',
              'X-Goog-Api-Key': apiKey,
            },
          }
        );
        if (res.ok) {
          const data = await res.json();
          return {
            id: data.id,
            placeId: data.id,
            name: data.displayName?.text || 'Selected Place',
            formattedAddress: data.formattedAddress,
            secondary: data.formattedAddress,
            latitude: data.location?.latitude,
            longitude: data.location?.longitude,
            city:
              data.addressComponents?.find((c) => c.types?.includes('locality'))?.longText || '',
          };
        }
      } catch (_) {}
    }

    // Unknown place: the caller must not guess coordinates.
    return null;
  },

  /**
   * Retrieve recent searches (last 5)
   */
  getRecentSearches: () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      try {
        const stored = window.localStorage.getItem(RECENT_SEARCHES_KEY);
        if (stored) return JSON.parse(stored).slice(0, 5);
      } catch (_) {}
    }
    return inMemoryRecentSearches.slice(0, 5);
  },

  /**
   * Add to recent searches (deduplicated, max 5)
   */
  addRecentSearch: (place) => {
    if (!place) return;
    const filtered = inMemoryRecentSearches.filter((p) => p.name !== place.name && p.id !== place.id);
    inMemoryRecentSearches = [place, ...filtered].slice(0, 5);

    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(inMemoryRecentSearches));
      } catch (_) {}
    }
  },

  /**
   * Clear recent searches
   */
  clearRecentSearches: () => {
    inMemoryRecentSearches = [];
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem(RECENT_SEARCHES_KEY);
      } catch (_) {}
    }
  },
};

export default placesSearchService;

