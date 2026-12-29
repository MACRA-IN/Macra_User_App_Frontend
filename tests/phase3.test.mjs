import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { decodePolyline, resolveRouteCoordinates } from '../src/services/routes/routeService.js';
import {
  TERMINAL_ORDER_STATUSES,
  isCodOrder,
  orderStatusLabel,
  paymentLabel,
} from '../src/utils/orderPayment.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('routeService decodes encoded Google polylines and never invents straight-line routes', () => {
  const encoded = '_p~iF~ps|U_ulLnnqC_mqNvxq`@';
  const pts = decodePolyline(encoded);
  assert.equal(pts.length, 3);
  assert.ok(Math.abs(pts[0].latitude - 38.5) < 0.001);
  assert.ok(Math.abs(pts[0].longitude - -120.2) < 0.001);

  assert.deepEqual(decodePolyline(''), []);
  assert.deepEqual(resolveRouteCoordinates(null), []);
  assert.deepEqual(resolveRouteCoordinates({ coordinates: [{ lat: 17.4, lng: 78.4 }] }), []);
  const resolved = resolveRouteCoordinates({ encodedPolyline: encoded });
  assert.equal(resolved.length, 3);
});

test('orderPayment formats server-derived COD & terminal status labels without fake values', () => {
  assert.equal(isCodOrder({ paymentMethod: 'cod' }), true);
  assert.equal(isCodOrder({ paymentMethod: 'UPI' }), false);
  assert.equal(paymentLabel({ paymentMethod: 'COD', paymentStatus: 'COLLECTED' }), 'Cash on Delivery • Paid');
  assert.equal(
    paymentLabel({ paymentMethod: 'COD', paymentStatus: 'PENDING', cashToCollect: 381.45 }),
    'Cash on Delivery • ₹381.45 due at delivery'
  );
  assert.equal(orderStatusLabel('READY_FOR_PICKUP'), 'Ready for pickup');
  assert.ok(TERMINAL_ORDER_STATUSES.includes('DELIVERED'));
});

test('OTP and Login screens implement single-input autofill and keyboard avoidance', () => {
  const loginSrc = fs.readFileSync(path.join(ROOT, 'src/app/login.js'), 'utf8');
  const otpSrc = fs.readFileSync(path.join(ROOT, 'src/app/otp.js'), 'utf8');
  assert.match(loginSrc, /KeyboardAvoidingView/);
  assert.match(loginSrc, /useSafeAreaInsets/);
  assert.match(otpSrc, /textContentType=\{Platform\.OS === 'ios' \? 'oneTimeCode' : undefined\}/);
  assert.match(otpSrc, /'sms-otp'/);
  assert.match(otpSrc, /maxLength=\{OTP_LENGTH\}/);
});

test('Post-order navigation resets checkout stack and tracking uses modular sheets + skeletons', () => {
  const paymentSelect = fs.readFileSync(path.join(ROOT, 'src/hooks/useOnlineCheckout.js'), 'utf8');
  const trackingSrc = fs.readFileSync(path.join(ROOT, 'src/app/order-tracking.js'), 'utf8');
  const homeSrc = fs.readFileSync(path.join(ROOT, 'src/app/home.js'), 'utf8');
  assert.match(paymentSelect, /dismissTo\('\/home'\)/);
  assert.match(trackingSrc, /OrderSummarySheet/);
  assert.match(trackingSrc, /OrderDeliveredView/);
  assert.match(trackingSrc, /FoodReviewSheet/);
  assert.match(trackingSrc, /RiderReviewSheet/);
  assert.match(trackingSrc, /OrderTrackingSkeleton/);
  assert.match(homeSrc, /FloatingTrackerPill/);
  assert.match(homeSrc, /orderStageFromStatus/);
});

test('App config enables Android resize mode and iOS Live Activities files exist (disabled for v1.0)', () => {
  const appJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8'));
  assert.equal(appJson.expo.android.softwareKeyboardLayoutMode, 'resize');
  assert.ok(!appJson.expo.plugins.includes('./plugins/withMacraLiveActivity'));

  const requiredFiles = [
    'metro.config.js',
    'plugins/withMacraLiveActivity.js',
    'ios-widgets/MacraOrderLiveActivity/MacraOrderAttributes.swift',
    'ios-widgets/MacraOrderLiveActivity/MacraOrderLiveActivityWidget.swift',
    'ios-widgets/MacraOrderLiveActivity/MacraLiveActivityModule.swift',
    'ios-widgets/MacraOrderLiveActivity/MacraLiveActivityModule.m',
    'src/services/notifications/liveActivityService.js',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Expected ${rel} to exist`);
  }
});

test('Design system integrity: zero Unicode emojis inside src/', () => {
  const EMOJI_REGEX = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}]/u;
  function walk(dir) {
    const found = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) found.push(...walk(full));
      else if (entry.isFile() && /\.(js|jsx|ts|tsx)$/.test(entry.name)) {
        const lines = fs.readFileSync(full, 'utf8').split('\n');
        lines.forEach((line, i) => {
          if (EMOJI_REGEX.test(line)) found.push(`${full}:${i + 1}`);
        });
      }
    }
    return found;
  }
  const emojis = walk(path.join(ROOT, 'src'));
  assert.deepEqual(emojis, []);
});

test('Native session persists in SecureStore with separate keys and purges legacy v1 key once', () => {
  const sessionSrc = fs.readFileSync(path.join(ROOT, 'src/services/session/sessionStore.js'), 'utf8');
  const layoutSrc = fs.readFileSync(path.join(ROOT, 'src/app/_layout.js'), 'utf8');
  assert.match(sessionSrc, /purgeLegacyKeyOnce/);
  assert.match(sessionSrc, /setItemAsync/);
  assert.match(sessionSrc, /macra\.customer\.refresh\.v2/);
  assert.match(layoutSrc, /hasSeenSplash/);
});

test('Out-of-coverage Coming Soon experience and support ticket limit removal are wired', () => {
  const viewSrc = fs.readFileSync(path.join(ROOT, 'src/components/location/ComingSoonCoverageView.js'), 'utf8');
  const homeSrc = fs.readFileSync(path.join(ROOT, 'src/app/home.js'), 'utf8');
  const unavailSrc = fs.readFileSync(path.join(ROOT, 'src/app/location-unavailable.js'), 'utf8');
  const supportSrc = fs.readFileSync(path.join(ROOT, 'src/app/support-ticket.js'), 'utf8');
  const supportRepoSrc = fs.readFileSync(path.join(ROOT, 'src/repositories/supportRepository.js'), 'utf8');

  assert.match(viewSrc, /Coming Soon/);
  assert.match(viewSrc, /Request a Macra Pod/);
  assert.match(viewSrc, /You’re on our map!/);
  assert.match(viewSrc, /You’ve already requested Macra in this area!/);
  assert.match(viewSrc, /ComingSoonIllustration/);
  assert.match(homeSrc, /ComingSoonCoverageView/);
  assert.match(unavailSrc, /ComingSoonCoverageView/);
  assert.doesNotMatch(supportSrc, /length\s*<\s*15/);
  assert.doesNotMatch(supportSrc, /min 15/);
  assert.doesNotMatch(supportRepoSrc, /length\s*<\s*15/);
});

test('Single-page basket review combines address check, items, coupon, and routes directly to payment', () => {
  const cartSrc = fs.readFileSync(path.join(ROOT, 'src/app/cart.js'), 'utf8');
  const checkoutSrc = fs.readFileSync(path.join(ROOT, 'src/app/checkout.js'), 'utf8');
  const checkoutAddrSrc = fs.readFileSync(path.join(ROOT, 'src/app/checkout-address.js'), 'utf8');

  assert.match(cartSrc, /DELIVERING TO/);
  assert.doesNotMatch(cartSrc, /FULFILLING MACRA KITCHEN/);
  assert.match(cartSrc, /Proceed to Pay/);
  assert.match(cartSrc, /checkout\.start\(/);
  assert.doesNotMatch(cartSrc, /router\.push\('\/payment-select'\)/);
  assert.match(cartSrc, /router\.push\('\/checkout-address'\)/);
  assert.doesNotMatch(cartSrc, /router\.push\('\/checkout'\)/);
  assert.match(cartSrc, /iconName="shopping-bag"/);
  assert.match(checkoutSrc, /Redirect href="\/cart"/);
  assert.match(checkoutAddrSrc, /returnTo:\s*'\/cart'/);
});

test('Search removes Trending Searches and renders Recent Searches with Clear option', () => {
  const searchSrc = fs.readFileSync(path.join(ROOT, 'src/app/search.js'), 'utf8');
  assert.doesNotMatch(searchSrc, /Trending Searches/);
  assert.doesNotMatch(searchSrc, /QUICK_SEARCH_TAGS/);
  assert.match(searchSrc, /Recent Searches/);
  assert.match(searchSrc, /Clear recent searches/);
});

test('Regression: cold-start notification tap, smart identity flow, gender normalization, and socket/security guards', () => {
  const notifSrc = fs.readFileSync(path.join(ROOT, 'src/services/notifications/notificationService.js'), 'utf8');
  const otpSrc = fs.readFileSync(path.join(ROOT, 'src/app/otp.js'), 'utf8');
  const regSrc = fs.readFileSync(path.join(ROOT, 'src/app/register.js'), 'utf8');
  const layoutSrc = fs.readFileSync(path.join(ROOT, 'src/app/_layout.js'), 'utf8');
  const socketSrc = fs.readFileSync(path.join(ROOT, 'src/services/socket/orderSocketService.js'), 'utf8');
  const mapSrc = fs.readFileSync(path.join(ROOT, 'src/components/common/LiveTrackingMap.js'), 'utf8');

  // Cold-start notification tap
  assert.match(notifSrc, /getLastNotificationResponseAsync/);
  assert.match(notifSrc, /lastHandledResponseId/);

  // Smart identity flow: never overwrite existing account on sign-up, guide unknown sign-in users
  assert.match(otpSrc, /res\.isNewUser\s*&&\s*\(pendingName \|\| pendingEmail \|\| pendingGender\)/);
  assert.match(otpSrc, /fromSignIn:\s*'1'/);
  assert.match(regSrc, /No account found for this number/);
  assert.match(regSrc, /replace\(\/\\s\+\/g,\s*'_'\)/);
  assert.match(otpSrc, /replace\(\/\\s\+\/g,\s*'_'\)/);

  // Phase 2 security & stability regressions
  assert.match(socketSrc, /export function disconnectOrderSocket/);
  assert.match(layoutSrc, /export function ErrorBoundary/);
  assert.match(layoutSrc, /!target\.startsWith\('\/\/'\)/);
  assert.match(otpSrc, /sanitizeInternalRedirect\(pendingRedirect\)/);
  assert.match(mapSrc, /function escapeHtml/);
});

test('Audit fixes: GET dedupe & retry-only-GET, stale offline cache, socket room cleanup, payment safe-area back bar', () => {
  const apiSrc = fs.readFileSync(path.join(ROOT, 'src/services/api/apiClient.js'), 'utf8');
  const catSrc = fs.readFileSync(path.join(ROOT, 'src/repositories/catalogueRepository.js'), 'utf8');
  const socketSrc = fs.readFileSync(path.join(ROOT, 'src/services/socket/orderSocketService.js'), 'utf8');
  const trackSrc = fs.readFileSync(path.join(ROOT, 'src/app/order-tracking.js'), 'utf8');
  const rzpSrc = fs.readFileSync(path.join(ROOT, 'src/components/payment/RazorpayCheckout.js'), 'utf8');
  const custSrc = fs.readFileSync(path.join(ROOT, 'src/store/useCustomerStore.js'), 'utf8');

  assert.match(apiSrc, /inFlightGets/);
  assert.match(apiSrc, /method === 'get'/);
  assert.match(apiSrc, /safeDisconnectSocket/);
  assert.match(catSrc, /isStale:\s*true/);
  assert.match(socketSrc, /export function leaveOrderRoom/);
  assert.match(trackSrc, /leaveOrderRoom\(order\.id\)/);
  assert.match(trackSrc, /orderService\.fetchOrderDetails\(id\)/);
  assert.doesNotMatch(trackSrc, /orderService\.getOrderById/);
  assert.match(rzpSrc, /useSafeAreaInsets/);
  assert.match(rzpSrc, /Back to payment options/);
  assert.match(custSrc, /disconnectOrderSocket/);
});

test('Android release R8 guard: ProGuard keep plugin for WorkManager/Room is wired in app.json', () => {
  const appJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8'));
  assert.ok(appJson.expo.plugins.includes('./plugins/withProguardKeepWorkManager'));
  const pluginSrc = fs.readFileSync(path.join(ROOT, 'plugins/withProguardKeepWorkManager.js'), 'utf8');
  assert.match(pluginSrc, /WorkDatabase_Impl/);
  assert.match(pluginSrc, /androidx\.room\.RoomDatabase/);
  assert.match(pluginSrc, /androidx\.startup\.Initializer/);
  assert.match(pluginSrc, /com\.razorpay/);
});
