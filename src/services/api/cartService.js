/**
 * Cart API Service Abstraction
 * Server-side basket validation against kitchen live capacity and central price book.
 */

import apiClient from './apiClient';

const toValidateBody = (items = [], kitchenId, { cartId, addressId, couponCode } = {}) => ({
  cartId: cartId || 'cart-local',
  kitchenId: String(kitchenId || ''),
  ...(addressId ? { addressId: String(addressId) } : {}),
  items: (Array.isArray(items) ? items : []).map((i) => ({
    productId: String(i.product?.id || i.productId || i.id),
    quantity: Number(i.quantity) || 1,
    customizationOptionIds: Array.isArray(i.customizations)
      ? i.customizations.map((c) => String(c.id || c.optionId)).filter(Boolean)
      : [],
  })),
  ...(couponCode ? { couponCode: String(couponCode) } : {}),
});

export const cartService = {
  validateCart: (items, kitchenId, options = {}) => {
    return apiClient.post('/cart/validate', toValidateBody(items, kitchenId, options));
  },

  calculateBill: (items, kitchenId, deliveryAddressId, couponCode) => {
    return apiClient.post(
      '/cart/calculate-bill',
      toValidateBody(items, kitchenId, { addressId: deliveryAddressId, couponCode })
    );
  },
};

export default cartService;

