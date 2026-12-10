/**
 * Cart Repository
 * Validates basket constraints and calculates the bill on the server.
 */

import cartService from '../services/api/cartService';

export const cartRepository = {
  validateAndCalculateBill: async (items, kitchenId) => {
    return cartService.validateCart(items, kitchenId);
  },
};

export default cartRepository;
