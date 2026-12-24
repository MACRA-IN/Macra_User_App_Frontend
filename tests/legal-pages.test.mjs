import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

for (const file of ['src/app/privacy.js', 'src/app/terms.js']) {
  test(`B4: ${file} has real text (no demo notice, COD described, legal name from ENV)`, () => {
    const s = read(file);
    assert.doesNotMatch(s, /DEMO NOTICE/i);
    assert.doesNotMatch(s, /cashless/i);
    assert.doesNotMatch(s, /COD\)? is strictly unavailable/i);
    assert.doesNotMatch(s, /Macra Food/);
    assert.match(s, /ENV\.legalEntity/);
    assert.match(s, /Cash on Delivery/);
    assert.match(s, /LegalDocument/);
  });
}

test('B4: privacy policy names the real processors and the deletion path', () => {
  const s = read('src/app/privacy.js');
  for (const word of ['Razorpay', 'Google Maps', 'push', 'Delete Account', 'ENV.privacyEmail']) assert.ok(s.includes(word), word);
});
