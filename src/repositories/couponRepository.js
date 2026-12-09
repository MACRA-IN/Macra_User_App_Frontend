/**
 * Coupon Repository
 * Handles coupon validation, discount computation, and promo listings.
 *
 * NOTE: In production, coupon eligibility, minimum basket thresholds, and discount
 * limits are evaluated authoritatively by the Macra Admin pricing engine.
 */

import ENV from '../config/env';
import promotionsService from '../services/api/promotionsService';

const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

export const MOCK_AVAILABLE_COUPONS = [
  {
    code: 'MACRA100',
    title: 'Flat ₹100 Off',
    description: 'Save ₹100 on chef-crafted bowls and plates on orders above ₹499.',
    discountType: 'FLAT', // 'FLAT' | 'PERCENTAGE'
    discountValue: 100,
    minOrderAmount: 499,
    maxDiscount: 100,
    expiryDate: '2026-12-31',
    isExpired: false,
    tag: 'POPULAR',
  },
  {
    code: 'CLEAN20',
    title: '20% Off Nutrition Boost',
    description: 'Get 20% off up to ₹150 on clean meals and shakes. Min order ₹399.',
    discountType: 'PERCENTAGE',
    discountValue: 20,
    minOrderAmount: 399,
    maxDiscount: 150,
    expiryDate: '2026-11-30',
    isExpired: false,
    tag: 'BEST VALUE',
  },
  {
    code: 'HYDFIRST',
    title: 'Flat ₹75 Welcome Offer',
    description: 'Special Hyderabad launch discount on any order above ₹299.',
    discountType: 'FLAT',
    discountValue: 75,
    minOrderAmount: 299,
    maxDiscount: 75,
    expiryDate: '2026-12-15',
    isExpired: false,
    tag: 'WELCOME',
  },
  {
    code: 'EXPIRED50',
    title: 'Expired Festive Code',
    description: 'Sample expired coupon for testing validation rules.',
    discountType: 'FLAT',
    discountValue: 50,
    minOrderAmount: 200,
    maxDiscount: 50,
    expiryDate: '2026-09-01',
    isExpired: true,
    tag: 'EXPIRED',
  },
];

export const couponRepository = {
  getAvailableCoupons: async () => {
    if (!ENV.useMocks) {
      try {
        return { success: true, coupons: await promotionsService.getCoupons() };
      } catch (error) {
        return { success: false, coupons: [], error: error?.message || 'Could not load coupons.' };
      }
    }
    await delay(150);
    return {
      success: true,
      coupons: MOCK_AVAILABLE_COUPONS.filter((c) => !c.isExpired),
    };
  },

  /** Live mode: the server checks validity, limits and the customer's history. */
  validateCoupon: async (code, subtotal, deliveryFee) => {
    if (!ENV.useMocks) {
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
    }
    await delay(250);
    if (!code || code.trim() === '') {
      return {
        isValid: false,
        error: 'Please enter a valid coupon code.',
      };
    }

    const cleanCode = code.trim().toUpperCase();
    const coupon = MOCK_AVAILABLE_COUPONS.find((c) => c.code === cleanCode);

    if (!coupon) {
      return {
        isValid: false,
        error: `Coupon "${cleanCode}" is invalid or does not exist.`,
      };
    }

    if (coupon.isExpired) {
      return {
        isValid: false,
        error: `Coupon "${cleanCode}" has expired on ${coupon.expiryDate}.`,
      };
    }

    if (subtotal < coupon.minOrderAmount) {
      return {
        isValid: false,
        error: `Order subtotal must be at least ₹${coupon.minOrderAmount} to apply "${cleanCode}". Add ₹${coupon.minOrderAmount - subtotal} more.`,
      };
    }

    // Calculate authoritative discount
    let discount = 0;
    if (coupon.discountType === 'FLAT') {
      discount = coupon.discountValue;
    } else if (coupon.discountType === 'PERCENTAGE') {
      discount = Math.round((subtotal * coupon.discountValue) / 100);
      if (coupon.maxDiscount) {
        discount = Math.min(discount, coupon.maxDiscount);
      }
    }

    return {
      isValid: true,
      coupon: {
        ...coupon,
        computedDiscount: discount,
      },
      message: `Coupon "${cleanCode}" applied! You saved ₹${discount}.`,
    };
  },
};

export default couponRepository;

