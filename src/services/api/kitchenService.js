/**
 * Kitchen Assignment API Service Abstraction
 * Handles automatic assignment of the optimal Macra Central/Cloud Kitchen.
 *
 * NOTE: Customers cannot manually pick a kitchen. Kitchen assignment is computed
 * dynamically based on customer delivery coordinates, kitchen load, and live inventory.
 */

import apiClient from './apiClient';

export const kitchenService = {
  // cartProductIds (optional): the estimate then uses the prep time of the actual basket items.
  assignKitchenByCoordinates: (latitude, longitude, { cartProductIds } = {}) => {
    const ids = Array.isArray(cartProductIds)
      ? [...new Set(cartProductIds.map(String).filter((id) => /^[A-Za-z0-9_-]{1,80}$/.test(id)))].slice(0, 100)
      : [];
    return apiClient.post('/kitchens/assignment', {
      latitude,
      longitude,
      ...(ids.length ? { cartProductIds: ids } : {}),
    });
  },

  fetchKitchenStatus: (kitchenId) => {
    return apiClient.get(`/kitchens/${kitchenId}/status`);
  },
};

export default kitchenService;

