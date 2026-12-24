import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('B9: invoice URLs do not double /api/v1 (was /api/v1/api/v1/... -> 404)', () => {
  const src = read('src/services/api/invoiceService.js');
  const match = src.match(/export function getOrderApiBase\(apiUrl = ENV\.apiUrl\) \{\s*return (.+);\s*\}/);
  assert.ok(match, 'getOrderApiBase strips the /api/v1 suffix');
  // eslint-disable-next-line no-new-func
  const base = new Function('apiUrl', `return ${match[1]};`);
  assert.equal(base('https://api.example.test/api/v1'), 'https://api.example.test');
  assert.equal(base('https://api.example.test/api/v1/'), 'https://api.example.test');
  assert.equal(base('https://api.example.test'), 'https://api.example.test');
  assert.match(src, /\$\{getOrderApiBase\(\)\}\/api\/v1\/orders\//);
});

test('B9: place search sends a session token and resolves picked suggestions on the server', () => {
  const svc = read('src/services/location/placesSearchService.js');
  assert.match(svc, /sessionToken: currentSessionToken\(\)/);
  assert.match(svc, /locationService\.placeDetails\(placeId/);
  assert.match(svc, /loc\.distanceKm != null/);
  assert.match(read('src/services/api/locationService.js'), /\/geo\/place\//);
});

test('B9: kitchen checks for the same spot are shared, and GPS jitter does not move the delivery spot', async () => {
  const repo = read('src/repositories/kitchenRepository.js');
  assert.match(repo, /sharedAssignment\(\s*assignmentKey\(location\)/);
  assert.match(repo, /toFixed\(4\)/);
  const store = read('src/store/useLocationStore.js');
  assert.match(store, /DEVICE_DELIVERY_MOVE_METERS = 30/);
  assert.match(store, /currentDelivery\.source === 'device' && moved/);
});

test('B9: pin screen shows the address without waiting for the kitchen check; web map ignores echoes', () => {
  const pin = read('src/app/location-pin.js');
  assert.match(pin, /const addressStep =/);
  assert.match(pin, /const zoneStep = kitchenRepository/);
  assert.match(pin, /await Promise\.all\(\[addressStep, zoneStep\]\)/);
  const web = read('src/components/common/RealMapView.js');
  assert.doesNotMatch(web, /isInternalMoveRef/);
  assert.match(web, /sameCoord\(next, lastMapCenterRef\.current\)/);
});
