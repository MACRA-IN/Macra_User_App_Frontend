/**
 * Cart Repository
 * Validates basket constraints and calculates bill breakdown.
 *
 * NOTE: Fee rules, tax percentages, packaging charges, and delivery thresholds
 * are abstracted via billingConfig and clearly marked as DEMO values until
 * backend integration is wired to the Macra Admin price book.
 */

import ENV from '../config/env';
import cartService from '../services/api/cartService';
import DEMO_BILLING_CONFIG from '../config/billingConfig';

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

export const cartRepository = {
  validateAndCalculateBill: async (items, kitchenId) => {
    if (!ENV.useMocks) {
      return cartService.validateCart(items, kitchenId);
    }
    await delay(200);

    const demoBill = DEMO_BILLING_CONFIG.calculateDemoBill(items);

    return {
      success: true,
      isValid: true,
      ...demoBill,
      notice: 'Demo pricing calculation. Authoritative bill is computed by Macra central billing.',
    };
  },
};

export default cartRepository;
