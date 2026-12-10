/**
 * Coupon Repository
 * Validates promotional codes and fetches active coupons from the server.
 */

import promotionsService from '../services/api/promotionsService';

export const couponRepository = {
  getAvailableCoupons: async () => {
    try {
      return { success: true, coupons: await promotionsService.getCoupons() };
    } catch (error) {
      return { success: false, coupons: [], error: error?.message || 'Could not load coupons.' };
    }
  },

  validateCoupon: async (code, subtotal, deliveryFee) => {
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) return { isValid: false, error: 'Please enter a valid coupon code.' };
    try {
      const [result, coupons] = await Promise.all([
        promotionsService.validateCoupon(cleanCode, subtotal, deliveryFee),
        promotionsService.getCoupons().catch(() => []),
      ]);
      const details = coupons.find((c) => c.code === cleanCode) || { code: cleanCode, title: cleanCode };
      return {
        isValid: true,
        coupon: { ...details, code: cleanCode, computedDiscount: result.discount },
        message: result.message,
      };
    } catch (error) {
      return { isValid: false, error: error?.message || `Coupon "${cleanCode}" could not be applied.` };
    }
  },
};

export default couponRepository;
