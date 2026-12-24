import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import {
  isSavedAddressId,
  savedAddressNear,
  initialSavedAddress,
} from '../src/utils/addressMatch.js';

const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

const home = { id: '12', label: 'Home', latitude: 17.4400, longitude: 78.4400, isDefault: true };
const office = { id: '15', label: 'Office', latitude: 17.4500, longitude: 78.3800 };

test('B8: guest GPS spots are not saved addresses; server ids are', () => {
  assert.equal(isSavedAddressId('loc_1712345'), false);
  assert.equal(isSavedAddressId(null), false);
  assert.equal(isSavedAddressId('12'), true);
});

test('B8: a saved address at the guest spot is used after sign-in, a far one is not', () => {
  const nearHome = { id: 'loc_1', latitude: 17.4405, longitude: 78.4402 }; // ~60 m away
  assert.equal(savedAddressNear([office, home], nearHome)?.id, '12');
  const elsewhere = { id: 'loc_2', latitude: 17.4300, longitude: 78.4400 }; // ~1.1 km away
  assert.equal(savedAddressNear([office, home], elsewhere), null);
  assert.equal(savedAddressNear([], nearHome), null);
});

test('B8: Delivery Address screen highlights the current saved address, else the default', () => {
  assert.equal(initialSavedAddress({ id: '15' }, [home, office])?.id, '15');
  assert.equal(initialSavedAddress({ id: 'loc_9', latitude: 10, longitude: 10 }, [office, home])?.id, '12');
  assert.equal(initialSavedAddress(null, []), null);
});

test('B8: signing in from the cart loads saved addresses and reads the address fresh', () => {
  const cart = read('src/app/cart.js');
  assert.match(cart, /handleSignedInFromCart/);
  assert.match(cart, /syncAccountData\(\{ applyDefaultAddress: false \}\)/);
  assert.match(cart, /useCustomerStore\.getState\(\)\.selectedAddress/);
  const sheet = read('src/components/common/AuthSheet.js');
  assert.match(sheet, /syncAccountData/);
  const picker = read('src/app/checkout-address.js');
  assert.match(picker, /syncAccountData/);
  assert.match(picker, /Loading your saved addresses/);
});

test('B8: the login sheet moves above the keyboard without KeyboardAvoidingView', () => {
  const sheet = read('src/components/common/AuthSheet.js');
  assert.doesNotMatch(sheet, /KeyboardAvoidingView/);
  assert.match(sheet, /useKeyboardOverlap\(overlayRef\)/);
  assert.match(sheet, /paddingBottom: keyboardOverlap/);
});

test('B8: only paid, recent orders count as in progress (never unpaid or failed attempts)', async () => {
  const { isLiveOrder } = await import('../src/utils/orderPayment.js');
  const now = Date.parse('2026-12-24T08:12:00Z');
  const recent = '2026-12-24T08:09:16Z';
  assert.equal(isLiveOrder({ status: 'PENDING_PAYMENT', createdAt: recent }, now), false);
  assert.equal(isLiveOrder({ status: 'PAYMENT_FAILED', createdAt: recent }, now), false);
  assert.equal(isLiveOrder({ status: 'CONFIRMED', createdAt: recent }, now), true);
  assert.equal(isLiveOrder({ status: 'OUT_FOR_DELIVERY', createdAt: recent }, now), true);
  assert.equal(isLiveOrder({ status: 'CONFIRMED', createdAt: '2026-12-22T10:00:00Z' }, now), false);
  assert.equal(isLiveOrder({ status: 'DELIVERED', createdAt: recent }, now), false);
  for (const rel of ['src/app/profile.js', 'src/app/home.js', 'src/app/orders.js']) {
    assert.match(read(rel), /isLiveOrder\(o\)/, rel);
  }
});
