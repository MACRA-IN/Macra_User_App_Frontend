import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { formatEtaRange, homeEtaDisplay, rangeFrom, smoothRange } from '../src/utils/eta.js';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

test('B4-3: ranges come from the server etaRange, else minutes + 5-minute band', () => {
  assert.deepEqual(rangeFrom({ etaRange: { lo: 30, hi: 40 } }), { lo: 30, hi: 40 });
  assert.deepEqual(rangeFrom({ estimatedDeliveryMinutes: 28 }), { lo: 28, hi: 33 });
  assert.equal(rangeFrom({}), null);
  assert.equal(formatEtaRange({ lo: 30, hi: 35 }), '30-35 min');
});

test('B4-3: smoothing ignores changes under 2 minutes and never shows an ETA in the past', () => {
  const shown = { lo: 30, hi: 35 };
  assert.equal(smoothRange(shown, { lo: 31, hi: 36 }), shown);
  assert.deepEqual(smoothRange(shown, { lo: 27, hi: 32 }), { lo: 27, hi: 32 });
  assert.deepEqual(smoothRange(null, { lo: -3, hi: 2 }), { lo: 1, hi: 2 });
});

test('B4-9: home header never shows "Live ETA"', () => {
  assert.deepEqual(homeEtaDisplay({ activeOrder: { etaRange: { lo: 12, hi: 17 } }, kitchen: { estimatedDeliveryMinutes: 30 } }).text, '12-17 min');
  assert.equal(homeEtaDisplay({ kitchen: { etaRange: { lo: 25, hi: 30 } } }).text, '25-30 min');
  assert.equal(homeEtaDisplay({ status: 'loading' }).skeleton, true);
  assert.equal(homeEtaDisplay({ status: 'failed' }).text, '30-35 min');
  assert.equal(homeEtaDisplay({ status: 'failed', zoneEtaMinutes: 40 }).text, '40-45 min');

  const home = read('src/app/home.js');
  assert.doesNotMatch(home, /'Live ETA'/);
  assert.match(home, /<SkeletonLoader width=\{96\}/);
  const tracking = read('src/app/order-tracking.js');
  assert.doesNotMatch(tracking, /'Live ETA'/);
});

test('B4-3: cart asks for the estimate of the actual basket items', () => {
  const cart = read('src/app/cart.js');
  assert.match(cart, /evaluateKitchenServiceability\(\{ latitude: lat, longitude: lng \}, \{ cartProductIds:/);
  const service = read('src/services/api/kitchenService.js');
  assert.match(service, /cartProductIds: ids/);
});
