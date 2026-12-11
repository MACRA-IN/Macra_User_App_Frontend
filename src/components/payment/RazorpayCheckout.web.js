/**
 * Razorpay Checkout (UPI, cards, netbanking, wallets).
 *
 * Opens Razorpay's own checkout for a server-created payment intent
 * ({ keyId, orderId, amount, currency } from POST /orders or /payments/create-intent).
 * The amount comes from the server, never from the cart. The result is only a claim:
 * the caller must send it to POST /payments/verify, which checks the signature server-side.
 *
 * Web: loads checkout.js into the page. Native: runs checkout.js inside a WebView and hands
 * UPI app links (upi://, intent://, tez://, phonepe://, paytmmp://) to the phone.
 */
import { useEffect, useRef } from 'react';
import { CHECKOUT_SRC, checkoutOptions } from './checkoutOptions';

function loadWebScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No browser window'));
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${CHECKOUT_SRC}"]`);
    const script = existing || document.createElement('script');
    script.addEventListener('load', () => resolve());
    script.addEventListener('error', () => reject(new Error('Could not load the payment page. Check your connection.')));
    if (!existing) {
      script.src = CHECKOUT_SRC;
      script.async = true;
      document.body.appendChild(script);
    }
  });
}

export default function RazorpayCheckout({ intent, prefill, onSuccess, onDismiss, onFailure }) {
  const handlers = useRef({ onSuccess, onDismiss, onFailure });
  handlers.current = { onSuccess, onDismiss, onFailure };

  useEffect(() => {
    if (!intent) return undefined;
    let cancelled = false;
    let finished = false;
    loadWebScript()
      .then(() => {
        if (cancelled) return;
        const rzp = new window.Razorpay({
          ...checkoutOptions(intent, prefill),
          handler: (response) => {
            finished = true;
            handlers.current.onSuccess(response);
          },
          modal: {
            ondismiss: () => {
              if (!finished) handlers.current.onDismiss();
            },
          },
        });
        rzp.on('payment.failed', (res) => {
          finished = true;
          handlers.current.onFailure(res?.error?.description || 'Payment failed. Please try again.');
        });
        rzp.open();
      })
      .catch((err) => !cancelled && handlers.current.onFailure(err.message));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent?.orderId]);

  return null;
}

