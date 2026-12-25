import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

test('B0-1: Cart shows selectedAddress (never Home browsing location) and clears stale selectedAddress on GPS/pin pick', () => {
  const cart = read('src/app/cart.js');
  assert.match(cart, /const hasSavedAddress = isBackendAddressId\(selectedAddress\?\.addressId \|\| selectedAddress\?\.id\)/);
  assert.match(cart, /import \{[^}]*Platform[^}]*\} from 'react-native'/);
  assert.doesNotMatch(cart, /deliveryLocation\?\.label \|\| selectedAddress\?\.label/);

  const loc = read('src/app/location.js');
  assert.match(loc, /useCustomerStore\.getState\(\)\.setSelectedAddress\(null\)/);

  const pin = read('src/app/location-pin.js');
  assert.match(pin, /if \(params\.fromAddressEdit !== 'true'\)\s*\{\s*useCustomerStore\.getState\(\)\.setSelectedAddress\(null\)/);

  const addresses = read('src/app/addresses.js');
  assert.match(addresses, /useLocationStore\.getState\(\)\.setDeliveryFromSaved\(addr\)/);

  const home = read('src/app/home.js');
  assert.match(home, /const handleAddToCart = \(product\) => \{\s*if \(!isServiceable\)/);
});

test('B0-2: Native does not duplicate pushes with local sendAlert, ignores PENDING_PAYMENT generic text, uses compact icon, and clears deviceId on logout', () => {
  const layout = read('src/app/_layout.js');
  assert.match(layout, /st === 'PENDING_PAYMENT' \|\| !STATUS_LABELS\[st\]\) return;/);
  assert.doesNotMatch(layout, /'Your order status updated'/);
  assert.match(layout, /Order confirmed — payment received/);
  assert.match(layout, /if \(Platform\.OS === 'web'\) \{\s*notificationService\s*\.sendAlert/);

  const appJson = read('app.json');
  assert.match(appJson, /"icon": "\.\/assets\/android-icon-monochrome\.png"/);

  const pushReg = read('src/services/notifications/devicePushRegistration.js');
  assert.match(pushReg, /SecureStore\.getItemAsync\(DEVICE_ID_KEY\)/);
});

test('B0-3: Home header passes unified etaText to FloatingTrackerPill and resets smoothing key', () => {
  const home = read('src/app/home.js');
  assert.match(home, /const etaKey = `\$\{etaDisplay\.source\}:\$\{activeOrder\?\.id \|\| assignedKitchen\?\.id \|\| ''\}`;/);
  assert.match(home, /etaText=\{etaHeaderText\}/);

  const pill = read('src/components/orders/FloatingTrackerPill.js');
  assert.match(pill, /etaText: etaTextProp = null/);
  assert.match(pill, /const etaText = etaTextProp \|\| formatEtaRange\(rangeFrom\(order\)\) \|\| '';/);
});

test('B0-4: AppText memoized, freezeOnBlur enabled, inlineRequires enabled, Home poll AppState-guarded', () => {
  const appText = read('src/components/common/AppText.js');
  assert.match(appText, /export default React\.memo\(AppText\);/);

  const layout = read('src/app/_layout.js');
  assert.match(layout, /freezeOnBlur: true/);

  const metro = read('metro.config.js');
  assert.match(metro, /inlineRequires: true/);

  const home = read('src/app/home.js');
  assert.match(home, /AppState\.currentState === 'active'\)\s*\{\s*refreshActiveOrder\(\);/);
});
