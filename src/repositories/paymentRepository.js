/**
 * Payment Repository
 * Online payments abstraction (UPI, Cards, NetBanking, Wallets).
 *
 * NOTE: Macra operates exclusively on 100% online payments.
 * Cash on Delivery (COD) is strictly unsupported.
 */

import ENV from '../config/env';
import paymentService from '../services/api/paymentService';

const delay = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

export const paymentRepository = {
  createPaymentIntent: async (orderId, amount) => {
    if (!ENV.useMocks) {
      return paymentService.createPaymentIntent(orderId, amount);
    }
    await delay(350);
    return {
      success: true,
      paymentIntentId: 'pi_macra_' + Math.random().toString(36).substr(2, 9),
      amount,
      currency: 'INR',
      supportedMethods: ['UPI', 'CARDS', 'NET_BANKING'],
      codAllowed: false, // Explicitly no COD
    };
  },

  /**
   * Processes online payment.
   * Supports simulationMode: 'SUCCESS' | 'PENDING' | 'FAILURE'
   */
  processOnlinePayment: async (paymentDetails) => {
    if (!ENV.useMocks) {
      return paymentService.verifyPayment(paymentDetails);
    }
    await delay(600);

    const mode = paymentDetails.simulationMode || 'SUCCESS';
    const txnId = 'txn_macra_' + Date.now();

    if (mode === 'FAILURE') {
      return {
        success: false,
        status: 'FAILED',
        error: 'Payment declined by issuing bank (insufficient funds or bank timeout).',
        transactionId: txnId,
        method: paymentDetails.method || 'UPI',
        amount: paymentDetails.amount,
      };
    }

    if (mode === 'PENDING') {
      return {
        success: false,
        status: 'PENDING',
        message: 'Awaiting bank settlement confirmation. Payment verification is pending.',
        transactionId: txnId,
        method: paymentDetails.method || 'UPI',
        amount: paymentDetails.amount,
      };
    }

    return {
      success: true,
      status: 'CAPTURED',
      transactionId: txnId,
      method: paymentDetails.method || 'UPI',
      amount: paymentDetails.amount,
      paidAt: new Date().toISOString(),
      bankRef: 'REF' + Math.floor(100000 + Math.random() * 900000),
    };
  },

  checkPaymentStatus: async (transactionId) => {
    await delay(400);
    // Simulates payment verification check
    return {
      success: true,
      transactionId,
      status: 'CAPTURED',
      verifiedAt: new Date().toISOString(),
    };
  },
};

export default paymentRepository;

