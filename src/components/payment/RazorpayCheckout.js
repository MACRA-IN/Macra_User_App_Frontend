/**
 * Razorpay Checkout — Native Android & iOS implementation.
 *
 * - Inside an Expo Development Build / standalone Android or iOS build where the native
 *   `react-native-razorpay` module is linked, invokes `NativeRazorpay.open(options)` directly
 *   (full native UPI intent for GPay, PhonePe, Paytm, BHIM, plus Cards, Netbanking & Wallets).
 * - Inside Expo Go (where native Razorpay isn't linked), gracefully falls back to Razorpay's
 *   official `checkout.js` inside a WebView with external UPI scheme handoff.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { Linking, Modal, NativeModules, StyleSheet, View, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors } from '../../theme';
import { CHECKOUT_SRC, checkoutOptions } from './checkoutOptions';

let NativeRazorpay = null;
try {
  if (NativeModules?.RNRazorpayCheckout) {
    const pkg = require('react-native-razorpay');
    NativeRazorpay = pkg.default || pkg;
  }
} catch {
  NativeRazorpay = null;
}

function nativeHtml(options) {
  const json = JSON.stringify(options).replace(/</g, '\\u003c');
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<script src="${CHECKOUT_SRC}"></script></head><body style="margin:0;background:#fff">
<script>
  function send(m){ window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
  var done = false;
  try {
    var opts = ${json};
    opts.handler = function (r) { done = true; send({ type: 'success', response: r }); };
    opts.modal = { ondismiss: function () { if (!done) send({ type: 'dismiss' }); } };
    var rzp = new Razorpay(opts);
    rzp.on('payment.failed', function (r) { done = true; send({ type: 'failed', message: (r && r.error && r.error.description) || '' }); });
    rzp.open();
  } catch (e) { send({ type: 'failed', message: 'Could not open the payment page.' }); }
</script></body></html>`;
}

const EXTERNAL_SCHEMES = /^(upi|intent|tez|phonepe|paytmmp|gpay|bhim|credpay|mobikwik):/i;

function NativeSdkCheckout({ intent, prefill, preferredMethod, onSuccess, onDismiss, onFailure }) {
  const handlers = useRef({ onSuccess, onDismiss, onFailure });
  handlers.current = { onSuccess, onDismiss, onFailure };
  const openedRef = useRef(null);

  useEffect(() => {
    if (!intent?.orderId || openedRef.current === intent.orderId) return;
    openedRef.current = intent.orderId;
    const opts = checkoutOptions(intent, prefill, preferredMethod);
    NativeRazorpay.open(opts)
      .then((response) => {
        handlers.current.onSuccess(response);
      })
      .catch((error) => {
        const code = Number(error?.code);
        if (code === 0 || /cancel/i.test(String(error?.description || ''))) {
          handlers.current.onDismiss();
        } else {
          handlers.current.onFailure(
            error?.description || 'Payment failed. Please try again.'
          );
        }
      });
  }, [intent, prefill, preferredMethod]);

  return null;
}

function WebViewFallbackCheckout({ intent, prefill, preferredMethod, onSuccess, onDismiss, onFailure }) {
  const html = useMemo(
    () => (intent ? nativeHtml(checkoutOptions(intent, prefill, preferredMethod)) : null),
    [intent, prefill, preferredMethod]
  );

  const onMessage = (event) => {
    let msg;
    try {
      msg = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }
    if (msg.type === 'success') onSuccess(msg.response);
    else if (msg.type === 'dismiss') onDismiss();
    else if (msg.type === 'failed') onFailure(msg.message || 'Payment failed. Please try again.');
  };

  const onShouldStart = (req) => {
    if (EXTERNAL_SCHEMES.test(req.url)) {
      Linking.openURL(req.url).catch(() =>
        onFailure('No UPI app found on this phone. Choose another payment option.')
      );
      return false;
    }
    return true;
  };

  return (
    <Modal visible={Boolean(intent)} animationType="slide" onRequestClose={onDismiss}>
      <View style={styles.native}>
        {html ? (
          <WebView
            originWhitelist={['*']}
            source={{ html, baseUrl: 'https://checkout.razorpay.com' }}
            onMessage={onMessage}
            onShouldStartLoadWithRequest={onShouldStart}
            setSupportMultipleWindows={false}
            javaScriptEnabled
            startInLoadingState
            renderLoading={() => (
              <View style={styles.loading}>
                <ActivityIndicator color={colors.primary} />
              </View>
            )}
          />
        ) : null}
      </View>
    </Modal>
  );
}

export default function RazorpayCheckout(props) {
  if (!props.intent) return null;
  if (NativeRazorpay && typeof NativeRazorpay.open === 'function') {
    return <NativeSdkCheckout {...props} />;
  }
  return <WebViewFallbackCheckout {...props} />;
}

const styles = StyleSheet.create({
  native: { flex: 1, backgroundColor: '#FFFFFF' },
  loading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});
