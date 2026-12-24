import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import {
  zoomToDelta,
  deltaToZoom,
  coordKey,
  sameCoord,
  isValidCoord,
  LruCache,
  nativeMapEnabled,
  distanceMeters,
  gpsNoticeFor,
} from '../src/utils/mapGeo.js';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const require = createRequire(import.meta.url);

test('B6: zoom and region deltas round-trip; coordinates key at 5 decimals', () => {
  const d = zoomToDelta(18.5);
  assert.ok(d.latitudeDelta > 0.001 && d.latitudeDelta < 0.002);
  assert.ok(Math.abs(deltaToZoom(d.longitudeDelta) - 18.5) < 1e-9);
  assert.equal(coordKey(17.3850001, 78.4867449), '17.38500,78.48674');
  assert.equal(coordKey('x', 1), '');
  assert.equal(sameCoord({ latitude: 17.385, longitude: 78.4867 }, { latitude: 17.385004, longitude: 78.486705 }), true);
  assert.equal(sameCoord({ latitude: 17.385, longitude: 78.4867 }, { latitude: 17.3851, longitude: 78.4867 }), false);
  assert.equal(isValidCoord(0, 0), false);
  assert.equal(isValidCoord(17.4, 78.5), true);
  const m = distanceMeters({ latitude: 17.385, longitude: 78.4867 }, { latitude: 17.386, longitude: 78.4867 });
  assert.ok(m > 100 && m < 120, String(m));
});

test('B6: LRU cache keeps the most recently used entries', () => {
  const c = new LruCache(2);
  c.set('a', 1);
  c.set('b', 2);
  assert.equal(c.get('a'), 1); // a is now newest
  c.set('c', 3); // evicts b
  assert.equal(c.has('b'), false);
  assert.equal(c.get('a'), 1);
  assert.equal(c.get('c'), 3);
  assert.equal(c.size, 2);
});

test('B6-7: EXPO_PUBLIC_NATIVE_MAP defaults on; native map also needs a platform key', () => {
  assert.equal(nativeMapEnabled(undefined), true);
  assert.equal(nativeMapEnabled(''), true);
  assert.equal(nativeMapEnabled('false'), false);
  assert.equal(nativeMapEnabled('0'), false);
  assert.equal(nativeMapEnabled('true'), true);
  const picker = read('src/components/map/LocationMapPicker.native.js');
  assert.match(picker, /extra\?\.nativeMaps\?\.\[Platform\.OS\]/);
  assert.match(picker, /RealMapView/);
  assert.match(read('src/components/map/LocationMapPicker.js'), /export default RealMapView/);
});

test('B6-6: app.config.js wires keys from EAS env only, and only when present', () => {
  const load = () => {
    delete require.cache[require.resolve('../app.config.js')];
    return require('../app.config.js');
  };
  const base = { name: 'MACRA', plugins: ['expo-router'], extra: { router: {} } };
  const saved = { a: process.env.GOOGLE_MAPS_ANDROID_API_KEY, i: process.env.GOOGLE_MAPS_IOS_API_KEY };
  try {
    delete process.env.GOOGLE_MAPS_ANDROID_API_KEY;
    delete process.env.GOOGLE_MAPS_IOS_API_KEY;
    let cfg = load()({ config: base });
    assert.deepEqual(cfg.extra.nativeMaps, { android: false, ios: false });
    assert.equal(cfg.plugins.some((p) => (Array.isArray(p) ? p[0] : p) === 'react-native-maps'), false);

    process.env.GOOGLE_MAPS_ANDROID_API_KEY = 'test-android';
    cfg = load()({ config: base });
    assert.deepEqual(cfg.extra.nativeMaps, { android: true, ios: false });
    const plugin = cfg.plugins.find((p) => Array.isArray(p) && p[0] === 'react-native-maps');
    assert.deepEqual(plugin[1], { androidGoogleMapsApiKey: 'test-android' });
    assert.deepEqual(cfg.extra.router, {});
  } finally {
    if (saved.a === undefined) delete process.env.GOOGLE_MAPS_ANDROID_API_KEY; else process.env.GOOGLE_MAPS_ANDROID_API_KEY = saved.a;
    if (saved.i === undefined) delete process.env.GOOGLE_MAPS_IOS_API_KEY; else process.env.GOOGLE_MAPS_IOS_API_KEY = saved.i;
  }
  const appJson = read('app.json');
  assert.doesNotMatch(appJson, /googleMapsApiKey|androidGoogleMapsApiKey|GMSApiKey/);
});

test('B6-2: NativeMapView is uncontrolled, memoised, Google provider, no pin marker', () => {
  const src = read('src/components/map/NativeMapView.js');
  assert.match(src, /provider=\{PROVIDER_GOOGLE\}/);
  assert.match(src, /initialRegion=\{initialRegion\}/);
  assert.doesNotMatch(src, /\sregion=\{/);
  assert.match(src, /onRegionChangeComplete=\{handleRegionChangeComplete\}/);
  assert.match(src, /animateToRegion/);
  assert.match(src, /toolbarEnabled=\{false\}/);
  assert.match(src, /moveOnMarkerPress=\{false\}/);
  assert.match(src, /rotateEnabled=\{false\}/);
  assert.match(src, /pitchEnabled=\{false\}/);
  assert.match(src, /export default React\.memo\(NativeMapView\)/);
  assert.doesNotMatch(src, /<Marker/);
});

test('B6-3/4/5: picker debounces 250 ms, cancels stale lookups, caches, and explains GPS problems', () => {
  const src = read('src/app/location-pin.js');
  assert.match(src, /SETTLE_DEBOUNCE_MS = 250/);
  assert.match(src, /SEARCH_DEBOUNCE_MS = 300/);
  assert.match(src, /geocodeAbortRef\.current\?\.abort\(\)/);
  assert.match(src, /searchAbortRef\.current\?\.abort\(\)/);
  assert.match(src, /geocodeCache\.get\(key\)/);
  assert.match(src, /getLastKnownCoords\(\)/);
  assert.match(src, /getFreshCoords\(/);
  assert.match(src, /We don't deliver here yet/);
  assert.match(src, /styles\.loadingLine/);
  assert.match(src, /<LocationMapPicker/);
  assert.equal(gpsNoticeFor('permission').action, 'settings');
  assert.ok(gpsNoticeFor('gps-off').title);
  assert.equal(gpsNoticeFor('other'), null);
  const repo = read('src/repositories/locationRepository.js');
  assert.match(repo, /if \(signal\?\.aborted\) return \{ success: false, aborted: true \}/);
});
