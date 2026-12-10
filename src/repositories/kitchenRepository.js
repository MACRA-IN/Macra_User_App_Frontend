/**
 * Kitchen Repository
 * Resolves kitchen assignment and serviceability via backend /kitchens/assignment and /kitchens/:id/status.
 */

import kitchenService from '../services/api/kitchenService';

export const kitchenRepository = {
  evaluateKitchenServiceability: async (location) => {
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

    const res = await kitchenService.assignKitchenByCoordinates(lat, lng);
    return {
      isServiceable: Boolean(res?.isServiceable),
      status: res?.status || (res?.isServiceable ? 'ASSIGNED' : 'OUT_OF_COVERAGE'),
      reason: res?.reason || null,
      title: res?.isServiceable ? 'Serviceable Neighbourhood' : 'Outside Delivery Area',
      message: res?.message || '',
      kitchen: res?.kitchen || null,
      distanceKm: res?.distanceKm ?? null,
      estimatedDeliveryMinutes: res?.estimatedDeliveryMinutes ?? null,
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
