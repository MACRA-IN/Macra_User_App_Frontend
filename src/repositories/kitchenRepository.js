/**
 * Kitchen Repository
 * Resolves kitchen assignment and serviceability via backend /kitchens/assignment and /kitchens/:id/status.
 */

import kitchenService from '../services/api/kitchenService';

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
    const evalRes = await kitchenRepository.evaluateKitchenServiceability(location);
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
