/**
 * Razorpay Checkout — Web implementation.
 * Loads official checkout.js and lets Razorpay manage its own responsive modal/iframe sizing
 * across desktop, tablet, and Chrome DevTools mobile viewports without conflicting !important rules.
 */
import { useEffect, useRef } from 'react';
import { CHECKOUT_SRC, checkoutOptions } from './checkoutOptions';

const STYLE_ID = 'macra-razorpay-web-fix';

function injectModalFixStyle() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .razorpay-container {
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      z-index: 2147483647 !important;
    }
    @media (max-width: 768px) {
      .razorpay-container > iframe.razorpay-checkout-frame {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        max-width: 100vw !important;
        max-height: 100vh !important;
        border: 0 !important;
        margin: 0 !important;
        transform: none !important;
      }
    }
  `;
  document.head.appendChild(style);
}

function loadWebScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No browser window'));
  injectModalFixStyle();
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

export default function RazorpayCheckout({ intent, prefill, preferredMethod, onSuccess, onDismiss, onFailure }) {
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
          ...checkoutOptions(intent, prefill, preferredMethod),
          handler: (response) => {
            finished = true;
            handlers.current.onSuccess(response);
          },
          modal: {
            escape: true,
            backdropclose: false,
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
