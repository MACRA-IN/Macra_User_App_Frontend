/**
 * Orders API Service Abstraction
 * Handles order placement, history, and live tracking.
 *
 * NOTE: Macra operates exclusively on 100% online payments.
 * Cash on Delivery (COD) is strictly unsupported.
 */

import apiClient from './apiClient';

export const orderService = {
  createOrder: (orderPayload) => {
    return apiClient.post('/orders', orderPayload);
  },

  fetchOrderHistory: () => {
    return apiClient.get('/orders');
  },

  fetchOrderDetails: (orderId) => {
    return apiClient.get(`/orders/${orderId}`);
  },

  trackOrder: (orderId) => {
    return apiClient.get(`/orders/${orderId}/track`);
  },
};

export default orderService;

