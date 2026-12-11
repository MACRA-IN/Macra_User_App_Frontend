/**
 * Razorpay Checkout options shared by the web and native checkout (UPI, cards, netbanking, wallets).
 *
 * Opens Razorpay's own checkout for a server-created payment intent
 * ({ keyId, orderId, amount, currency } from POST /orders or /payments/create-intent).
 * The amount comes from the server, never from the cart. The result is only a claim:
 * the caller must send it to POST /payments/verify, which checks the signature server-side.
 *
 * Web: loads checkout.js into the page. Native: runs checkout.js inside a WebView and hands
 * UPI app links (upi://, intent://, tez://, phonepe://, paytmmp://) to the phone.
 */
import { colors } from '../../theme';

export const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

export function checkoutOptions(intent, prefill) {
  return {
    key: intent.keyId,
    order_id: intent.orderId,
    amount: intent.amount,
    currency: intent.currency || 'INR',
    name: 'Macra',
    description: 'Food order',
    prefill: {
      name: prefill?.name || undefined,
      email: prefill?.email || undefined,
      contact: prefill?.contact || undefined,
    },
    theme: { color: colors.primary || '#E91E63' },
  };
}

