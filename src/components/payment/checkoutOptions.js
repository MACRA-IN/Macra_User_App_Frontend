/**
 * Razorpay Checkout options shared by the web and native checkout (UPI, cards, netbanking, wallets).
 *
 * Opens Razorpay's own PCI-safe checkout for a server-created payment intent
 * ({ keyId, orderId, amount, currency } from POST /orders or /payments/create-intent).
 * The amount comes from the server, never from the cart. The result is only a claim:
 * the caller must send it to POST /payments/verify, which checks the signature and capture status server-side.
 */
import { colors } from '../../theme';

export const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

function buildDisplayConfig(preferredMethod) {
  const allBlocks = {
    upi: {
      name: 'UPI (GPay, PhonePe, Paytm, BHIM)',
      instruments: [
        { method: 'upi', flows: ['intent', 'collect', 'qr'] },
      ],
    },
    card: {
      name: 'Credit & Debit Cards',
      instruments: [{ method: 'card' }],
    },
    netbanking: {
      name: 'Netbanking',
      instruments: [{ method: 'netbanking' }],
    },
    wallet: {
      name: 'Wallets',
      instruments: [{ method: 'wallet' }],
    },
  };

  const orderMap = {
    upi: ['upi', 'card', 'netbanking', 'wallet'],
    card: ['card', 'upi', 'netbanking', 'wallet'],
    netbanking: ['netbanking', 'upi', 'card', 'wallet'],
    wallet: ['wallet', 'upi', 'card', 'netbanking'],
  };

  const sequenceKeys = orderMap[preferredMethod] || ['upi', 'card', 'netbanking', 'wallet'];
  return {
    blocks: allBlocks,
    sequence: sequenceKeys.map((k) => `block.${k}`),
    preferences: {
      show_default_blocks: true,
    },
  };
}

export function checkoutOptions(intent, prefill, preferredMethod = null) {
  return {
    key: intent.keyId,
    order_id: intent.orderId,
    amount: intent.amount,
    currency: intent.currency || 'INR',
    name: 'Macra Food',
    description: intent.description || 'Macra Food order',
    prefill: {
      name: prefill?.name || undefined,
      email: prefill?.email || undefined,
      contact: prefill?.contact || undefined,
    },
    method: {
      upi: true,
      card: true,
      netbanking: true,
      wallet: true,
    },
    config: {
      display: buildDisplayConfig(preferredMethod),
    },
    theme: { color: colors.primary || '#FF2B85' },
  };
}
