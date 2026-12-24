import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('B3-6: AuthSheet and key form screens handle Android keyboard cleanly', () => {
  const authSheet = read('src/components/common/AuthSheet.js');
  // The sheet sits in a Modal, so it pads itself by the measured keyboard overlap (B8) instead of
  // KeyboardAvoidingView, which could leave the phone field under the keyboard.
  assert.match(authSheet, /paddingBottom: keyboardOverlap/);
  assert.match(authSheet, /keyboardShouldPersistTaps="handled"/);

  for (const rel of [
    'src/app/login.js',
    'src/app/otp.js',
    'src/app/address-edit.js',
    'src/app/profile-edit.js',
    'src/app/support-ticket.js',
    'src/app/delete-account.js',
  ]) {
    const src = read(rel);
    assert.match(src, /behavior=\{Platform\.OS === 'ios' \? 'padding' : 'height'\}/, rel);
  }
});

test('B3-8: Account Settings hosts Delete Account near bottom; Profile links to both; post-delete clears & redirects', () => {
  const settings = read('src/app/settings.js');
  const profile = read('src/app/profile.js');
  const del = read('src/app/delete-account.js');

  assert.match(settings, /Account Settings/);
  assert.match(settings, /router\.push\('\/delete-account'\)/);
  assert.match(settings, /safeArea/);
  assert.match(profile, /router\.push\('\/settings'\)/);
  // Delete Account lives only in Account Settings (removed from Profile to avoid a duplicate).
  assert.doesNotMatch(profile, /router\.push\('\/delete-account'\)/);
  assert.match(del, /apiClient\.post\('\/users\/me\/account\/deletion-request'/);
  assert.match(del, /clearCart\(\)/);
  assert.match(del, /await logout\(\)/);
  assert.match(del, /router\.replace\('\/login'\)/);
});

test('B3-10: Root mounts SafeAreaProvider and redirect-only routes never render unpadded UI', () => {
  const layout = read('src/app/_layout.js');
  const checkout = read('src/app/checkout.js');
  const proc = read('src/app/payment-processing.js');
  assert.match(layout, /SafeAreaProvider/);
  assert.match(checkout, /<Redirect href="\/cart" \/>/);
  assert.match(proc, /<Redirect href="\/cart" \/>/);
});
