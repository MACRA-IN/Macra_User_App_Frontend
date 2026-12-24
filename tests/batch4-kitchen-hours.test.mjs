import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import {
  formatOpensAt,
  isKitchenClosed,
  isKitchenClosedError,
  kitchenClosedErrorMessage,
  kitchenClosedMessage,
} from '../src/utils/kitchenStatus.js';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

test('B4-12: closed-kitchen text uses the server opensAt label', () => {
  assert.equal(formatOpensAt('8:00 am'), '8:00 AM');
  assert.equal(formatOpensAt('11:30 pm'), '11:30 PM');
  assert.equal(formatOpensAt(null), null);
  assert.equal(formatOpensAt('soon'), null);
  assert.equal(kitchenClosedMessage('8:00 am'), 'Kitchen is currently closed. Opens at 8:00 AM');
  assert.equal(kitchenClosedMessage(null), 'Kitchen is currently closed');
});

test('B4-12: status and error helpers', () => {
  assert.equal(isKitchenClosed(null), false, 'unknown status does not block (server re-checks)');
  assert.equal(isKitchenClosed({ isOpen: true }), false);
  assert.equal(isKitchenClosed({ isOpen: false }), true);
  const err = { code: 'KITCHEN_CLOSED', details: { opensAt: '8:00 am' } };
  assert.equal(isKitchenClosedError(err), true);
  assert.equal(kitchenClosedErrorMessage(err), 'Kitchen is currently closed. Opens at 8:00 AM');
  assert.equal(isKitchenClosedError({ code: 'ORDER_NOT_PAYABLE' }), false);
});

test('B4-12: cart polls status on focus every 30 s and disables checkout when closed', () => {
  const hook = read('src/hooks/useKitchenOpenStatus.js');
  assert.match(hook, /useFocusEffect/);
  assert.match(hook, /intervalMs = 30000/);
  assert.match(hook, /clearInterval\(timer\)/);
  const cart = read('src/app/cart.js');
  assert.match(cart, /useKitchenOpenStatus\(/);
  assert.match(cart, /disabled=\{kitchenClosed \|\| checkout\.busy\}/);
  assert.match(cart, /kitchenClosedMessage\(/);
});

test('B4-12: online checkout maps KITCHEN_CLOSED; Review Order blocks Proceed to Pay while closed', () => {
  const pay = read('src/hooks/useOnlineCheckout.js');
  assert.match(pay, /if \(isKitchenClosedError\(err\)\) return kitchenClosedErrorMessage\(err\);/);
  assert.match(read('src/app/cart.js'), /disabled=\{kitchenClosed \|\| checkout\.busy\}/);
});
