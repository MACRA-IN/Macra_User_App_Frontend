import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

test('Issue 1: useCustomerStore persists selectedAddress and safely handles setSelectedAddress(null)', () => {
  const store = read('src/store/useCustomerStore.js');
  assert.match(store, /SELECTED_ADDRESS_KEY = 'macra\.selectedAddress\.v1'/);
  assert.match(store, /loadPersistedSelectedAddress\(\)/);
  assert.match(store, /persistSelectedAddress\(address \|\| null\);\s*if \(!address\) \{\s*set\(\{ selectedAddress: null \}\);\s*return;\s*\}/);
  assert.match(store, /logout: \(\) => \{\s*clearSession\(\);\s*persistSelectedAddress\(null\);/);
});

test('Issue 1: Home GPS/pin changes clear stale selectedAddress; saved address selection syncs both stores', () => {
  const loc = read('src/app/location.js');
  assert.match(loc, /useCustomerStore\.getState\(\)\.setSelectedAddress\(null\)/);

  const pin = read('src/app/location-pin.js');
  assert.match(pin, /if \(params\.fromAddressEdit !== 'true'\)\s*\{\s*useCustomerStore\.getState\(\)\.setSelectedAddress\(null\)/);

  const addresses = read('src/app/addresses.js');
  assert.match(addresses, /useLocationStore\.getState\(\)\.setDeliveryFromSaved\(addr\)/);
});

test('Issue 1: Cart shows "Select Address", never auto-selects default/nearby, and opens SelectAddressSheet', () => {
  const cart = read('src/app/cart.js');
  assert.match(cart, /import \{[^}]*Platform[^}]*\} from 'react-native'/);
  assert.match(cart, /'Select Address'/);
  assert.match(cart, /<SelectAddressSheet/);
  assert.doesNotMatch(cart, /savedAddressNear\(/);
  assert.doesNotMatch(cart, /deliveryLocation\?\.label \|\| selectedAddress\?\.label/);
  assert.doesNotMatch(cart, /deliveryLocation\?\.formattedAddress \|\|\s*deliveryLocation\?\.addressLine/);
});

test('Issue 1: SelectAddressSheet puts Add New Address first, shows distance, blocks unserviceable, syncs all stores', () => {
  const sheet = read('src/components/address/SelectAddressSheet.js');
  const addIdx = sheet.indexOf('Add New Address');
  const savedIdx = sheet.indexOf('SAVED ADDRESSES');
  assert.ok(addIdx > 0 && savedIdx > addIdx, 'Add New Address must appear before SAVED ADDRESSES');
  assert.match(sheet, /calculateHaversineDistanceKm/);
  assert.match(sheet, /if \(!assignment\?\.isServiceable \|\| !assignment\?\.assignedKitchen\)/);
  assert.match(sheet, /useCustomerStore\.getState\(\)\.setSelectedAddress\(addr\)/);
  assert.match(sheet, /useCustomerStore\.getState\(\)\.setAssignedKitchen\(assignment\.assignedKitchen\)/);
  assert.match(sheet, /useLocationStore\.getState\(\)\.setDeliveryFromSaved\(addr\)/);
});
