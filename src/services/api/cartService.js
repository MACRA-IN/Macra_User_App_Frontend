/**
 * Cart API Service Abstraction
 * Server-side basket validation against kitchen live capacity and central price book.
 */

import apiClient from './apiClient';

export const cartService = {
  validateCart: (items, kitchenId) => {
    return apiClient.post('/cart/validate', { items, kitchenId });
  },

  calculateBill: (items, deliveryAddressId) => {
    return apiClient.post('/cart/calculate-bill', { items, deliveryAddressId });
  },
};

export default cartService;

