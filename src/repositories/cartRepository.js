/**
 * Cart Repository
 * Validates basket constraints and calculates the bill on the server.
 */

import cartService from '../services/api/cartService';

export const cartRepository = {
  validateAndCalculateBill: async (items, kitchenId, options = {}) => {
    return cartService.validateCart(items, kitchenId, options);
  },
};

export default cartRepository;
