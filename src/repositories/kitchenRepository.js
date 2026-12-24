/**
 * Kitchen Repository
 * Resolves kitchen assignment and serviceability via backend /kitchens/assignment and /kitchens/:id/status.
 */

import kitchenService from '../services/api/kitchenService';

// The same spot is asked about from several screens at once (Home under the pin screen, cart, profile)
// and GPS jitter changes coordinates by a metre or two. Calls for the same ~11 m spot share one request
// and its answer for a short while, so the server is not flooded and screens do not keep reloading.
const ASSIGNMENT_TTL_MS = 30_000;
const assignmentCache = new Map(); // key -> { at, promise }

export function assignmentKey(location, cartProductIds) {
  const lat = Number(location?.latitude ?? location?.lat);
  const lng = Number(location?.longitude ?? location?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '';
  const cart = Array.isArray(cartProductIds) && cartProductIds.length ? `|${[...cartProductIds].sort().join(',')}` : '';
  return `${lat.toFixed(4)},${lng.toFixed(4)}${cart}`;
}

export function sharedAssignment(key, load, now = Date.now()) {
  if (!key) return load();
  const hit = assignmentCache.get(key);
  if (hit && now - hit.at < ASSIGNMENT_TTL_MS) return hit.promise;
  const promise = load().catch((error) => {
    assignmentCache.delete(key); // never cache a failure
    throw error;
  });
  assignmentCache.set(key, { at: now, promise });
  if (assignmentCache.size > 50) assignmentCache.delete(assignmentCache.keys().next().value);
  return promise;
}

export const kitchenRepository = {
  evaluateKitchenServiceability: async (location, { cartProductIds } = {}) => {
    const lat = Number(location?.latitude ?? location?.lat);
    const lng = Number(location?.longitude ?? location?.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return {
        isServiceable: false,
        status: 'INVALID_COORDINATES',
        reason: 'MISSING_COORDINATES',
        title: 'Location Required',
        message: 'Please select a valid delivery location on the map.',
        kitchen: null,
      };
    }

    const res = await kitchenService.assignKitchenByCoordinates(lat, lng, { cartProductIds });
    const status = res?.status || (res?.isServiceable ? 'ASSIGNED' : 'OUT_OF_COVERAGE');
    // Backend reasons: OUTSIDE_SERVICE_AREA (no zone covers the point),
    // KITCHEN_CLOSED / ORDERING_PAUSED (a zone covers it but cannot take orders now).
    const temporarilyUnavailable = status === 'KITCHEN_CLOSED' || status === 'ORDERING_PAUSED'
      || res?.reason === 'KITCHEN_CLOSED' || res?.reason === 'ORDERING_PAUSED';
    let title = 'Outside Delivery Area';
    if (res?.isServiceable) title = 'Serviceable Neighbourhood';
    else if (status === 'KITCHEN_CLOSED' || res?.reason === 'KITCHEN_CLOSED') title = 'Kitchen Closed Right Now';
    else if (temporarilyUnavailable) title = 'Ordering Paused';
    const kitchen = res?.kitchen
      ? {
          ...res.kitchen,
          estimatedDeliveryMinutes:
            res?.estimatedDeliveryMinutes ?? res?.kitchen?.estimatedDeliveryMinutes ?? null,
          distanceKm: res?.distanceKm ?? res?.kitchen?.distanceKm ?? null,
          liveQueueCount: res?.liveQueueCount ?? res?.kitchen?.liveQueueCount ?? 0,
          etaBreakdown: res?.etaBreakdown ?? null,
          etaRange: res?.etaRange ?? res?.kitchen?.etaRange ?? null,
          etaConfidence: res?.etaConfidence ?? res?.kitchen?.etaConfidence ?? null,
          zoneEtaMinutes: res?.kitchen?.zoneEtaMinutes ?? null,
        }
      : null;

    return {
      isServiceable: Boolean(res?.isServiceable),
      status,
      reason: res?.reason || null,
      withinServiceArea: res?.withinServiceArea ?? temporarilyUnavailable,
      temporarilyUnavailable,
      opensAt: res?.opensAt || null,
      title,
      message: res?.message || '',
      kitchen,
      distanceKm: res?.distanceKm ?? null,
      estimatedDeliveryMinutes: res?.estimatedDeliveryMinutes ?? null,
      liveQueueCount: res?.liveQueueCount ?? 0,
      etaBreakdown: res?.etaBreakdown ?? null,
      unavailableProductIds: Array.isArray(res?.unavailableProductIds) ? res.unavailableProductIds : [],
    };
  },

  resolveKitchenForCoordinates: async (latitude, longitude) => {
    const evalRes = await kitchenRepository.evaluateKitchenServiceability({ latitude, longitude });
    return {
      success: evalRes.isServiceable,
      kitchen: evalRes.kitchen,
      isServiceable: evalRes.isServiceable,
      status: evalRes.status,
      distanceKm: evalRes.distanceKm,
      estimatedDeliveryMinutes: evalRes.estimatedDeliveryMinutes,
      assignmentReason: evalRes.message,
    };
  },

  assignKitchen: async (location) => {
    const evalRes = await sharedAssignment(
      assignmentKey(location),
      () => kitchenRepository.evaluateKitchenServiceability(location)
    );
    return {
      success: evalRes.isServiceable,
      assignedKitchen: evalRes.kitchen,
      isServiceable: evalRes.isServiceable,
      status: evalRes.status,
      withinServiceArea: evalRes.withinServiceArea,
      temporarilyUnavailable: evalRes.temporarilyUnavailable,
      reason: evalRes.reason,
      opensAt: evalRes.opensAt,
      title: evalRes.title,
      message: evalRes.message,
      distanceKm: evalRes.distanceKm,
      estimatedDeliveryMinutes: evalRes.estimatedDeliveryMinutes,
      assignmentReason: evalRes.message,
    };
  },

  getKitchenById: async (kitchenId) => {
    return kitchenService.fetchKitchenStatus(kitchenId);
  },
};

export default kitchenRepository;
