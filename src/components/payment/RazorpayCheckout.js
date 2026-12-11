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
import React, { useMemo } from 'react';
import { Linking, Modal, StyleSheet, View, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors } from '../../theme';
import { CHECKOUT_SRC, checkoutOptions } from './checkoutOptions';

function nativeHtml(options) {
  // Escape "<" so no value can close the script tag.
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

function NativeCheckout({ intent, prefill, onSuccess, onDismiss, onFailure }) {
  const html = useMemo(() => (intent ? nativeHtml(checkoutOptions(intent, prefill)) : null), [intent, prefill]);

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
      Linking.openURL(req.url).catch(() => onFailure('No UPI app found on this phone. Choose another payment option.'));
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
  return <NativeCheckout {...props} />;
}

const styles = StyleSheet.create({
  native: { flex: 1, backgroundColor: '#FFFFFF' },
  loading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});
