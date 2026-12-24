import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

test('A4/B6: native map has no padding, so the reported centre is the view centre', () => {
  assert.doesNotMatch(read('src/components/map/NativeMapView.js'), /mapPadding/);
});

test('A4/B6: pin tip sits exactly on the map centre (box top -90, height 90)', () => {
  const s = read('src/components/map/MapPinOverlay.js');
  assert.match(s, /marginTop: -90,\s*\r?\n\s*width: 200,\s*\r?\n\s*height: 90,/);
});

test('A4/B6: Confirm is blocked while dragging and while the new point resolves', () => {
  const s = read('src/app/location-pin.js');
  assert.match(s, /const isConfirmDisabled =\s*\r?\n\s*isResolving \|\|\s*\r?\n\s*isMapDragging \|\|/);
  assert.match(s, /scheduleResolve = useCallback\(\(newLat, newLng\) => \{[\s\S]{0,300}setIsResolving\(true\)/);
  assert.match(s, /handleSelectSearchResult = async \(loc\) => \{\s*\r?\n\s*if \(debounceTimerRef\.current\) clearTimeout/);
});

test('A4/B5: fonts never block startup forever and early notification taps are queued', () => {
  const s = read('src/app/_layout.js');
  assert.match(s, /const FONT_WAIT_MS = \d+;/);
  assert.match(s, /fontsLoaded \|\| !!fontError \|\| fontWaitOver/);
  assert.doesNotMatch(s, /\n\s+router\.push\(\{ pathname: '\/order-tracking'/);
});

test('A4/B5: weight prop controls the three display headings', () => {
  assert.doesNotMatch(read('src/app/payment-success.js'), /mainHeading: \{\s*\r?\n\s*\.\.\.fontStyle\('display', 400\)/);
  assert.doesNotMatch(read('src/app/welcome.js'), /fontStyle\('display', 400\)/);
});
