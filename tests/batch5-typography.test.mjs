import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import {
  fontStyle,
  fontMetrics,
  fontFamilyFor,
  normalizeWeight,
  resolveFontStyle,
  resolveVariant,
  fontScale,
} from '../src/theme/typeScale.js';
import { formatRupees, showsOriginal } from '../src/utils/price.js';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('B5-2: the scale matches the spec (size / line height / family)', () => {
  const expect = {
    display: [28, 34, 'PlusJakartaSans_800ExtraBold'],
    title1: [22, 28, 'PlusJakartaSans_700Bold'],
    title2: [18, 24, 'PlusJakartaSans_700Bold'],
    headline: [16, 22, 'PlusJakartaSans_600SemiBold'],
    body: [15, 22, 'Inter_400Regular'],
    bodyStrong: [15, 22, 'Inter_600SemiBold'],
    callout: [14, 20, 'Inter_500Medium'],
    caption: [13, 18, 'Inter_400Regular'],
    label: [11, 14, 'Inter_600SemiBold'],
    price: [16, 22, 'Inter_700Bold'],
    button: [16, 20, 'Inter_600SemiBold'],
  };
  for (const [name, [size, lh, family]] of Object.entries(expect)) {
    const s = fontStyle(name);
    assert.equal(s.fontSize, size, name);
    assert.equal(s.lineHeight, lh, name);
    assert.equal(s.fontFamily, family, name);
  }
  assert.equal(fontStyle('label').textTransform, 'uppercase');
  assert.equal(fontStyle('label').letterSpacing, 0.4);
  assert.deepEqual(fontStyle('price').fontVariant, ['tabular-nums']);
  // Negative tracking only on display and titles.
  for (const name of ['headline', 'body', 'callout', 'caption', 'price', 'button']) {
    assert.ok(fontStyle(name).letterSpacing >= 0, name);
  }
  assert.ok(fontStyle('display').letterSpacing < 0 && fontStyle('title1').letterSpacing < 0);
});

test('B5-2: legacy variant names still resolve; one family per weight', () => {
  assert.equal(resolveVariant('h3').name, 'headline');
  assert.equal(resolveVariant('tiny').name, 'micro');
  assert.equal(resolveVariant('bodySmall').name, 'caption');
  assert.equal(resolveVariant('nope').name, 'body');
  assert.equal(normalizeWeight('heavy'), 800);
  assert.equal(normalizeWeight('semibold'), 600);
  assert.equal(normalizeWeight('650'), 700);
  assert.equal(fontFamilyFor('body', 800), 'Inter_700Bold');
  assert.equal(fontFamilyFor('heading', 400), 'PlusJakartaSans_500Medium');
  assert.equal(fontMetrics('title1').fontFamily, undefined);
});

test('B5-2: AppText weight precedence keeps the old "style wins" behaviour and never sends fontWeight', () => {
  const prop = resolveFontStyle({ variant: 'body', weight: 'bold' }).resolved;
  assert.equal(prop.fontFamily, 'Inter_700Bold');
  assert.equal('fontWeight' in prop, false);

  const styleWeight = resolveFontStyle({ variant: 'body', weight: 'bold', flat: { fontWeight: '500' } }).resolved;
  assert.equal(styleWeight.fontFamily, 'Inter_500Medium');

  const spread = resolveFontStyle({ variant: 'h3', weight: 'heavy', flat: fontStyle('caption', 600) }).resolved;
  assert.equal(spread.fontFamily, 'Inter_600SemiBold');
  assert.equal(spread.fontSize, 13);

  const resizeOnly = resolveFontStyle({ variant: 'h1', weight: 'bold', flat: fontMetrics('title1') }).resolved;
  assert.equal(resizeOnly.fontFamily, 'PlusJakartaSans_700Bold');
  assert.equal(resizeOnly.fontSize, 22);

  const big = resolveFontStyle({ variant: 'caption', flat: { fontSize: 40 } }).resolved;
  assert.ok(big.lineHeight >= 48, 'large overrides get a line height that does not clip');
  assert.equal(fontScale.default, 1.3);
  assert.equal(fontScale.fixed, 1);
});

test('B5-1: fonts are bundled and gate the native splash; no Google Fonts link', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.ok(pkg.dependencies['@expo-google-fonts/inter']);
  assert.ok(pkg.dependencies['@expo-google-fonts/plus-jakarta-sans']);
  const layout = read('src/app/_layout.js');
  assert.match(layout, /useFonts\(fontAssets\)/);
  assert.match(layout, /SplashScreen\.preventAutoHideAsync\(\)/);
  assert.match(layout, /SplashScreen\.hideAsync\(\)/);
  assert.doesNotMatch(layout, /fonts\.googleapis\.com/);
  // Only the 8 weights used are bundled: never import a font package root (~12 MB).
  const typo = read('src/theme/typography.js');
  assert.doesNotMatch(typo, /from '@expo-google-fonts\/(inter|plus-jakarta-sans)';/);
  assert.equal((typo.match(/from '@expo-google-fonts\/[a-z-]+\/\d00[A-Za-z]+';/g) || []).length, 8);
});

test('B5-3: AppText caps font scaling; badges, chips and tab labels are fixed', () => {
  const appText = read('src/components/common/AppText.js');
  assert.match(appText, /maxFontSizeMultiplier=\{maxFontSizeMultiplier \?\? \(fixedScale \? fontScale\.fixed : fontScale\.default\)\}/);
  assert.match(read('src/components/layout/MobileBottomNav.js'), /fixedScale/);
  assert.match(read('src/components/layout/MobileHeader.js'), /fixedScale[^>]*badgeText/);
  assert.match(read('src/app/otp.js'), /<AppText fixedScale style=\{\[styles\.otpDigit/);
});

test('B5-6: PriceText formats server amounts and only strikes a higher old price', () => {
  assert.equal(formatRupees(120), '₹120');
  assert.equal(formatRupees('99.5'), '₹99.50');
  assert.equal(formatRupees(-20), '-₹20');
  assert.equal(formatRupees(undefined), '');
  assert.equal(formatRupees(''), '');
  assert.equal(showsOriginal(120, 150), true);
  assert.equal(showsOriginal(120, 120), false);
  assert.equal(showsOriginal(120, null), false);
  const price = read('src/components/common/PriceText.js');
  assert.match(price, /textDecorationLine: 'line-through'/);
  assert.match(price, /tabular-nums/);
  for (const f of ['src/components/common/ProductCard.js', 'src/app/product-details.js', 'src/app/cart.js']) {
    assert.match(read(f), /<PriceText amount=/, f);
  }
});

test('B5-5: typography audit stays at or under the post-migration count', () => {
  const out = JSON.parse(execFileSync(process.execPath, ['scripts/tools/typography-audit.mjs', '--json'], { cwd: ROOT }));
  assert.ok(out.total <= 40, `raw font values: ${out.total}`);
});
