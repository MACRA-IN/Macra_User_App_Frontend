import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('B2-1: theme palette uses approved MACRA colors', () => {
  const colors = read('src/theme/colors.js');
  assert.match(colors, /primary:\s*'#FF2D8D'/);
  assert.match(colors, /secondary:\s*'#FFD7E9'/);
  assert.match(colors, /background:\s*'#FFF6FA'/);
  assert.match(colors, /heading:\s*'#1F1F1F'/);
  assert.match(colors, /textPrimary:\s*'#1F1F1F'/);
  assert.doesNotMatch(colors, /#FF2B85/);
  assert.doesNotMatch(colors, /#FFCAE4/);
  assert.doesNotMatch(colors, /#FFFBFC/);
});

test('B2-1: high-visibility dish names, order prices, and Carb label avoid low-contrast/pink text', () => {
  const productCard = read('src/components/common/ProductCard.js');
  const productDetails = read('src/app/product-details.js');
  assert.doesNotMatch(productCard, /color=\{colors\.secondary\}[^>]*>\s*Carb/);
  assert.match(productDetails, /color=\{colors\.textPrimary\}[^>]*styles\.dishTitle/);
});

test('B2-3: support and privacy emails use @macra.in', () => {
  const envSrc = read('src/config/env.js');
  const support = read('src/app/support.js');
  const ticketDetails = read('src/app/ticket-details.js');
  const privacy = read('src/app/privacy.js');
  assert.match(envSrc, /support@macra\.in/);
  assert.match(envSrc, /privacy@macra\.in/);
  assert.doesNotMatch(support, /support@macrafood\.in/);
  assert.doesNotMatch(ticketDetails, /support@macrafood\.in/);
  assert.doesNotMatch(privacy, /privacy@macrafood\.in/);
});

test('B2-4: app display name is MACRA, legal entity is JUNE LABS PRIVATE LIMITED, identifiers unchanged', () => {
  const appJson = JSON.parse(read('app.json'));
  assert.equal(appJson.expo.name, 'MACRA');
  assert.equal(appJson.expo.slug, 'macra-user-frontend');
  assert.equal(appJson.expo.scheme, 'macra');
  assert.equal(appJson.expo.ios.bundleIdentifier, 'com.macra.food');
  assert.equal(appJson.expo.android.package, 'com.macra.food');
  assert.equal(appJson.expo.extra?.eas?.projectId, '267d0454-61a0-4332-bf85-58c85b921478');
  assert.match(read('src/components/layout/DesktopFooter.js'), /JUNE LABS PRIVATE LIMITED/);
  assert.match(read('src/components/payment/checkoutOptions.js'), /name:\s*'MACRA'/);
});
