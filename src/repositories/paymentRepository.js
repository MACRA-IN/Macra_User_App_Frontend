/**
 * Payment Repository
 * Launch payment method is Cash on Delivery, placed through POST /orders (see payment-select).
 * These online-payment helpers are kept for when ONLINE_PAYMENTS_ENABLED is turned on server-side;
 * no screen uses them while online payment is disabled.
 */

import paymentService from '../services/api/paymentService';
import orderService from '../services/api/orderService';

export const paymentRepository = {
  createPaymentIntent: async (orderId) => {
    return paymentService.createPaymentIntent(orderId);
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
