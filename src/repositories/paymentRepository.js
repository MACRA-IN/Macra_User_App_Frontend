/**
 * Payment Repository
 * Online payments via backend payment endpoints (UPI, Cards, NetBanking, Wallets).
 * Cash on Delivery (COD) is strictly unsupported.
 */

import paymentService from '../services/api/paymentService';
import orderService from '../services/api/orderService';

export const paymentRepository = {
  createPaymentIntent: async (orderId, amount) => {
    return paymentService.createPaymentIntent(orderId, amount);
  },

  processOnlinePayment: async (paymentDetails) => {
    return paymentService.verifyPayment(paymentDetails);
  },

  checkPaymentStatus: async (transactionId, orderId = null) => {
    if (orderId) {
      const res = await orderService.fetchOrderDetails(orderId);
      const status = res?.order?.paymentStatus || 'PENDING';
      return {
        success: status === 'CAPTURED',
        transactionId,
        status,
        verifiedAt: new Date().toISOString(),
      };
    }
    return {
      success: false,
      transactionId,
      status: 'PENDING',
    };
  },
};

export default paymentRepository;
