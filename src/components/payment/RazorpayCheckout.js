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
import {
  ActivityIndicator,
  Linking,
  Modal,
  NativeModules,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TurboModuleRegistry,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { colors } from '../../theme';
import { CHECKOUT_SRC, checkoutOptions } from './checkoutOptions';
import { fontMetrics, fontStyle } from '../../theme/typography';

// The app runs on the New Architecture, where a native module is found through TurboModuleRegistry;
// NativeModules is checked too for older builds. Expo Go has neither, and uses the WebView below.
function hasNativeRazorpay() {
  try {
    if (TurboModuleRegistry?.get?.('RNRazorpayCheckout')) return true;
  } catch {}
  return Boolean(NativeModules?.RNRazorpayCheckout);
}

let NativeRazorpay = null;
try {
  if (hasNativeRazorpay()) {
    const pkg = require('react-native-razorpay');
    NativeRazorpay = pkg.default || pkg;
  }
} catch {
  NativeRazorpay = null;
}

// Error codes of the Razorpay SDKs differ by platform: Android 0 = cancelled (2 = network error),
// iOS 2 = cancelled (0 = network error).
const CANCEL_CODE = Platform.OS === 'ios' ? 2 : 0;

// Android sends the description as a JSON string ({"error":{"description":"..."}}); iOS as plain text.
function readableError(error) {
  const raw = error?.description;
  if (typeof raw !== 'string' || !raw.trim()) return '';
  try {
    const parsed = JSON.parse(raw);
    return String(parsed?.error?.description || parsed?.description || '');
  } catch {
    return raw;
  }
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
        const message = readableError(error);
        if (code === CANCEL_CODE || /cancel/i.test(message)) {
          handlers.current.onDismiss();
        } else {
          handlers.current.onFailure(message || 'Payment failed. Please try again.');
        }
      });
  }, [intent, prefill, preferredMethod]);

  return null;
}

// Razorpay's page opens a UPI app with an Android intent URL
// (intent://pay?...#Intent;scheme=upi;package=...;end), which Linking cannot open: turn it into upi://pay?...
function toLaunchUrl(url) {
  if (!/^intent:/i.test(url)) return url;
  const match = url.match(/^intent:\/\/([^#]*)#Intent;(.*)$/i);
  const scheme = match && (match[2].match(/(?:^|;)scheme=([^;]+)/i) || [])[1];
  return scheme ? `${scheme}://${match[1]}` : null;
}

function WebViewFallbackCheckout({ intent, prefill, preferredMethod, onSuccess, onDismiss, onFailure }) {
  const insets = useSafeAreaInsets();
  const latest = useRef({ intent, prefill, preferredMethod });
  latest.current = { intent, prefill, preferredMethod };
  // Built once for each payment: a new source on every render of the parent (prefill is a new object
  // each time) would reload the payment page while the customer is paying.
  const source = useMemo(() => {
    const { intent: i, prefill: p, preferredMethod: m } = latest.current;
    return i ? { html: nativeHtml(checkoutOptions(i, p, m)), baseUrl: 'https://checkout.razorpay.com' } : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent?.orderId]);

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
      const target = toLaunchUrl(req.url);
      const noApp = () => onFailure('No UPI app found on this phone. Choose another payment option.');
      if (target) Linking.openURL(target).catch(noApp);
      else noApp();
      return false;
    }
    return true;
  };

  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0
  );

  return (
    <Modal
      visible={Boolean(intent)}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent={false}
      onRequestClose={onDismiss}
    >
      <View style={[styles.native, { paddingTop: topInset, paddingBottom: insets.bottom }]}>
        <View style={styles.headerBar}>
          <Pressable
            onPress={onDismiss}
            style={styles.backBtn}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Back to payment options"
          >
            <Text style={styles.backChevron}>{'‹'}</Text>
            <Text style={styles.backLabel}>Back</Text>
          </Pressable>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Secure payment
          </Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.webViewWrap}>
          {source ? (
            <WebView
              originWhitelist={['*']}
              source={source}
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
  headerBar: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  backBtn: {
    minWidth: 68,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  backChevron: {
    ...fontMetrics('display'),
    color: '#111827',
    marginTop: -2,
  },
  backLabel: {
    ...fontStyle('body', 600),
    color: '#111827',
  },
  headerTitle: {
    ...fontStyle('body', 700),
    color: '#111827',
  },
  headerSpacer: {
    minWidth: 68,
  },
  webViewWrap: { flex: 1, backgroundColor: '#FFFFFF' },
  loading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});
