/**
 * Kitchen Assignment API Service Abstraction
 * Handles automatic assignment of the optimal Macra Central/Cloud Kitchen.
 *
 * NOTE: Customers cannot manually pick a kitchen. Kitchen assignment is computed
 * dynamically based on customer delivery coordinates, kitchen load, and live inventory.
 */

import apiClient from './apiClient';

export const kitchenService = {
  assignKitchenByCoordinates: (latitude, longitude) => {
    return apiClient.post('/kitchens/assignment', {
      latitude,
      longitude,
    });
  },

  fetchKitchenStatus: (kitchenId) => {
    return apiClient.get(`/kitchens/${kitchenId}/status`);
  },
};

export default kitchenService;

