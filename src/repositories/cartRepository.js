/**
 * Cart Repository
 * Validates basket constraints and calculates the bill. In live mode the server computes it.
 */

import ENV from '../config/env';
import cartService from '../services/api/cartService';
import { calculateBill } from '../config/billingConfig';

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

export const cartRepository = {
  validateAndCalculateBill: async (items, kitchenId) => {
    if (!ENV.useMocks) {
      return cartService.validateCart(items, kitchenId);
    }
    await delay(200);

    return {
      success: true,
      isValid: true,
      ...calculateBill(items),
    };
  },
};

export default cartRepository;
