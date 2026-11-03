/**
 * Payment API Service Abstraction
 * Handles online payment gateway integration (UPI, Cards, NetBanking, Wallets).
 *
 * NOTE: Macra operates exclusively on 100% online payments.
 * Cash on Delivery (COD) is strictly unsupported.
 */

import apiClient from './apiClient';

export const paymentService = {
  createPaymentIntent: (orderId, amount) => {
    return apiClient.post('/payments/create-intent', {
      orderId,
      amount,
      currency: 'INR',
    });
  },

  verifyPayment: (paymentData) => {
    return apiClient.post('/payments/verify', paymentData);
  },
};

export default paymentService;

