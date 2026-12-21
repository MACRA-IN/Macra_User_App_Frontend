/**
 * Payment API Service Abstraction
 * Handles online payment gateway integration (UPI, Cards, NetBanking, Wallets).
 *
 * Cash on Delivery orders never call this service. Online orders (Razorpay) get a payment
 * intent from POST /orders or /payments/create-intent, and the result is checked server-side
 * by POST /payments/verify.
 */

import apiClient from './apiClient';

export const paymentService = {
  // The server prices the order; only the order id is sent (the endpoint rejects anything else).
  createPaymentIntent: (orderId) => {
    return apiClient.post('/payments/create-intent', { orderId: String(orderId) });
  },

  verifyPayment: (paymentData) => {
    return apiClient.post('/payments/verify', paymentData);
  },

  getPaymentStatus: (orderId) => {
    return apiClient.get(`/payments/${encodeURIComponent(String(orderId))}/status`);
  },

  retryPayment: (orderId) => {
    return apiClient.post(`/payments/${encodeURIComponent(String(orderId))}/retry`);
  },
};

export default paymentService;

