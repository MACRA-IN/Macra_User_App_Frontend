import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

test('Issue 2: foreground push suppressed (in-app banner only); checkout never covered', () => {
  const notifSvc = read('src/services/notifications/notificationService.js');
  assert.match(notifSvc, /shouldShowBanner:\s*false/);
  assert.match(notifSvc, /shouldShowAlert:\s*false/);
  assert.match(notifSvc, /shouldShowList:\s*false/);

  const layout = read('src/app/_layout.js');
  assert.match(layout, /pathname === '\/cart' \|\| pathname === '\/payment' \|\| pathname === '\/checkout'\) return null;/);
  assert.match(layout, /st === 'PENDING_PAYMENT' \|\| !STATUS_LABELS\[st\]\) return;/);
  assert.doesNotMatch(layout, /'Your order status updated'/);
  assert.match(layout, /Order confirmed, payment received/);
  assert.match(layout, /if \(Platform\.OS === 'web'\) \{\s*notificationService\s*\.sendAlert/);
});

test('Issue 2: macra-wordmark notification branding and SecureStore logout cleanup', () => {
  const appJson = read('app.json');
  assert.match(appJson, /"icon": "\.\/assets\/notification-wordmark\.png"/);
  assert.match(appJson, /"color": "#FF2D8D"/);

  const layout = read('src/app/_layout.js');
  assert.match(layout, /require\('\.\.\/\.\.\/assets\/macra-wordmark\.png'\)/);

  const pushReg = read('src/services/notifications/devicePushRegistration.js');
  assert.match(pushReg, /SecureStore\.getItemAsync\(DEVICE_ID_KEY\)/);
});
