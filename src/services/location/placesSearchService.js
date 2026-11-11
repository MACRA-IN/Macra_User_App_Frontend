/**
 * Google Places Autocomplete (New) & Places Search Service
 *
 * Provides:
 * 1. Google Places Autocomplete (New) API integration with session tokens.
 * 2. Bias to India and user's current GPS device location within 50km radius.
 * 3. Distance calculation in km using origin or Haversine formula.
 * 4. Resilient curated Hyderabad places directory for instant offline/mock performance.
 * 5. Recent search persistence (last 5 searches).
 */

import { Platform } from 'react-native';
import ENV from '../../config/env';

const HYDERABAD_PLACES_DIRECTORY = [
  {
    id: 'hyd_metro_madhapur',
    name: 'Madhapur Metro Station',
    secondary: 'Near Metro Pillar C1725, Madhapur, Hyderabad',
    area: 'Madhapur',
    city: 'Hyderabad',
    pincode: '500081',
    latitude: 17.4385,
    longitude: 78.397,
  },
  {
    id: 'hyd_police_madhapur',
    name: 'Madhapur Police Station',
    secondary: 'Police Station Road, Kavuri Hills, Madhapur, Hyderabad',
    area: 'Madhapur',
    city: 'Hyderabad',
    pincode: '500081',
    latitude: 17.4485,
    longitude: 78.3908,
  },
  {
    id: 'hyd_inorbit_mall',
    name: 'Inorbit Mall Cyberabad',
    secondary: 'APIIC Software Layout, Mindspace, Madhapur, Hyderabad',
    area: 'Madhapur',
    city: 'Hyderabad',
    pincode: '500081',
    latitude: 17.435,
    longitude: 78.3845,
  },
  {
    id: 'hyd_mindspace',
    name: 'Mindspace IT Park',
    secondary: 'Building 12D, HITEC City, Madhapur, Hyderabad',
    area: 'HITEC City',
    city: 'Hyderabad',
    pincode: '500081',
    latitude: 17.4411,
    longitude: 78.3789,
  },
  {
    id: 'hyd_durgam_cheruvu',
    name: 'Durgam Cheruvu Cable Bridge',
    secondary: 'Jubilee Hills - Madhapur Road, VIP Hills, Hyderabad',
    area: 'Jubilee Hills',
    city: 'Hyderabad',
    pincode: '500033',
    latitude: 17.432,
    longitude: 78.388,
  },
  {
    id: 'hyd_ameerpet_metro',
    name: 'Ameerpet Metro Interchange',
    secondary: 'Maitrivanam, Ameerpet, Hyderabad, Telangana',
    area: 'Ameerpet',
    city: 'Hyderabad',
    pincode: '500038',
    latitude: 17.4357,
    longitude: 78.4446,
  },
  {
    id: 'hyd_kompally_junction',
    name: 'Kompally Junction',
    secondary: 'Near Suchitra, NH 44, Kompally, Secunderabad',
    area: 'Kompally',
    city: 'Hyderabad',
    pincode: '500014',
    latitude: 17.534,
    longitude: 78.487,
  },
  {
    id: 'hyd_banjara_hills_12',
    name: 'Banjara Hills Road No. 12',
    secondary: 'Near MLA Colony, Banjara Hills, Hyderabad',
    area: 'Banjara Hills',
    city: 'Hyderabad',
    pincode: '500034',
    latitude: 17.4156,
    longitude: 78.4357,
  },
  {
    id: 'hyd_jubilee_checkpost',
    name: 'Jubilee Hills Check Post',
    secondary: 'Road No. 36 & Road No. 1, Jubilee Hills, Hyderabad',
    area: 'Jubilee Hills',
    city: 'Hyderabad',
    pincode: '500033',
    latitude: 17.4319,
    longitude: 78.4073,
  },
  {
    id: 'hyd_gachibowli_stadium',
    name: 'Gachibowli Indoor Stadium',
    secondary: 'Old Mumbai Highway, Gachibowli, Hyderabad',
    area: 'Gachibowli',
    city: 'Hyderabad',
    pincode: '500032',
    latitude: 17.4401,
    longitude: 78.3489,
  },
  {
    id: 'hyd_kondapur_rta',
    name: 'Kondapur RTA Junction',
    secondary: 'Kondapur Main Road, Near Botanical Gardens, Hyderabad',
    area: 'Kondapur',
    city: 'Hyderabad',
    pincode: '500084',
    latitude: 17.4699,
    longitude: 78.3578,
  },
  {
    id: 'hyd_ikea',
    name: 'IKEA Hyderabad',
    secondary: 'Raidurg, HITEC City, Hyderabad, Telangana',
    area: 'HITEC City',
    city: 'Hyderabad',
    pincode: '500081',
    latitude: 17.438,
    longitude: 78.3735,
  },
  {
    id: 'hyd_cyber_towers',
    name: 'Cyber Towers',
    secondary: 'Patrika Nagar, HITEC City, Hyderabad, Telangana',
    area: 'HITEC City',
    city: 'Hyderabad',
    pincode: '500081',
    latitude: 17.4504,
    longitude: 78.3808,
  },
  {
    id: 'hyd_kphb_metro',
    name: 'KPHB Colony Metro Station',
    secondary: 'Kukatpally Housing Board Colony, Hyderabad',
    area: 'Kukatpally',
    city: 'Hyderabad',
    pincode: '500072',
    latitude: 17.4932,
    longitude: 78.3995,
  },
  {
    id: 'hyd_secunderabad_stn',
    name: 'Secunderabad Railway Station',
    secondary: 'Station Road, Secunderabad, Telangana',
    area: 'Secunderabad',
    city: 'Hyderabad',
    pincode: '500003',
    latitude: 17.4344,
    longitude: 78.5015,
  },
];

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

// Session cache for debounced queries
const queryCache = new Map();

// In-memory / localStorage recent searches store
const RECENT_SEARCHES_KEY = 'macra_recent_location_searches';
let inMemoryRecentSearches = [
  {
    id: 'hyd_metro_madhapur',
    name: 'Madhapur Metro Station',
    secondary: 'Madhapur, Hyderabad',
    area: 'Madhapur',
    city: 'Hyderabad',
    pincode: '500081',
    latitude: 17.4385,
    longitude: 78.397,
  },
  {
    id: 'hyd_inorbit_mall',
    name: 'Inorbit Mall Cyberabad',
    secondary: 'Mindspace, Madhapur, Hyderabad',
    area: 'Madhapur',
    city: 'Hyderabad',
    pincode: '500081',
    latitude: 17.435,
    longitude: 78.3845,
  },
];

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

    const apiKey =
      process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ||
      process.env.EXPO_PUBLIC_FIREBASE_API_KEY ||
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
                  secondary: pred.structuredFormat?.secondaryText?.text || 'Hyderabad, Telangana',
                  area: pred.structuredFormat?.secondaryText?.text?.split(',')[0]?.trim() || 'Hyderabad',
                  city: 'Hyderabad',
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

    // Comprehensive Fallback: Filter Hyderabad Places Directory with calculated Haversine distance
    const lower = cleanQuery.toLowerCase();
    const matches = HYDERABAD_PLACES_DIRECTORY.filter(
      (item) =>
        item.name.toLowerCase().includes(lower) ||
        item.secondary.toLowerCase().includes(lower) ||
        item.area.toLowerCase().includes(lower)
    ).map((item) => {
      let distanceKm = null;
      if (userCoords?.latitude && userCoords?.longitude) {
        distanceKm = calculateHaversineDistanceKm(
          userCoords.latitude,
          userCoords.longitude,
          item.latitude,
          item.longitude
        );
      }
      return {
        ...item,
        distanceKm,
        isGooglePlace: false,
      };
    });

    // Sort by distance if available
    matches.sort((a, b) => {
      if (a.distanceKm != null && b.distanceKm != null) {
        return a.distanceKm - b.distanceKm;
      }
      return 0;
    });

    queryCache.set(cacheKey, matches);
    return matches;
  },

  /**
   * Fetch Place Details ONCE upon selecting an autocomplete item
   */
  getPlaceDetails: async (placeId) => {
    // 1. Check directory first
    const fromDir = HYDERABAD_PLACES_DIRECTORY.find((p) => p.id === placeId || p.placeId === placeId);
    if (fromDir) return fromDir;

    // 2. Fetch from Google Places Details API (New) if needed
    const apiKey =
      process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ||
      process.env.EXPO_PUBLIC_FIREBASE_API_KEY ||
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
            city: 'Hyderabad',
          };
        }
      } catch (_) {}
    }

    // Fallback default
    return {
      id: placeId,
      name: 'Selected Place',
      area: 'Hyderabad',
      city: 'Hyderabad',
      pincode: '500081',
      latitude: 17.4483,
      longitude: 78.3915,
      secondary: 'Hyderabad, Telangana',
    };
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

