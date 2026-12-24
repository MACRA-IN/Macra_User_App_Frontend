#!/usr/bin/env node
/**
 * Generates every app icon / splash / favicon size from two owner-supplied masters:
 *
 *   assets/brand/icon-master-1024.png   1024x1024 (or larger, square) full app icon artwork
 *   assets/brand/splash-mark.png        square mark for the splash screen (Android 12+ masks it to a circle)
 *
 *   node scripts/make-brand-assets.mjs            # writes the outputs listed below
 *   node scripts/make-brand-assets.mjs --check    # only reports what is missing / wrong
 *
 * Outputs (then commit them and point app.json at them, see store-readiness/fixes/DECISIONS.md):
 *   assets/icon.png                         1024x1024, no alpha (iOS App Store requirement), Off-White background
 *   assets/store/play-icon-512.png          512x512 32-bit PNG (Google Play listing icon)
 *   assets/android-adaptive-foreground.png  1024x1024 transparent, artwork inside the central 66% safe zone
 *   assets/android-icon-monochrome.png      1024x1024 white silhouette from the artwork's alpha (Android 13 themed icon)
 *   assets/splash-icon.png                  1024x1024 transparent, square mark centred
 *   assets/favicon.png                      48x48
 *
 * Uses jimp-compact, which Expo already installs (@expo/image-utils). No network, no secrets.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const BRAND = path.join(ROOT, 'assets', 'brand');
const ICON_MASTER = path.join(BRAND, 'icon-master-1024.png');
const SPLASH_MASTER = path.join(BRAND, 'splash-mark.png');
const OFF_WHITE = 0xfff6faff;
const checkOnly = process.argv.includes('--check');

function fail(message) {
  console.error(`OWNER-INPUT: ${message}`);
  process.exitCode = 2;
}

let Jimp;
try {
  Jimp = require('jimp-compact');
} catch {
  console.error('jimp-compact is not installed (it comes with Expo). Run npm install first.');
  process.exit(1);
}

async function load(file, label) {
  if (!fs.existsSync(file)) {
    fail(`${path.relative(ROOT, file)} is missing (${label}). Current assets are kept.`);
    return null;
  }
  const img = await Jimp.read(file);
  const { width, height } = img.bitmap;
  if (width !== height) fail(`${path.relative(ROOT, file)} must be square (got ${width}x${height}).`);
  if (width < 1024) fail(`${path.relative(ROOT, file)} must be at least 1024 px (got ${width}).`);
  return img;
}

async function write(img, rel) {
  const out = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await img.writeAsync(out);
  console.log(`wrote ${rel} (${img.bitmap.width}x${img.bitmap.height})`);
}

function flatten(img, size, background = OFF_WHITE) {
  const canvas = new Jimp(size, size, background);
  canvas.composite(img.clone().resize(size, size), 0, 0);
  // Drop the alpha channel entirely: every pixel fully opaque.
  canvas.scan(0, 0, size, size, function scan(_x, _y, idx) { this.bitmap.data[idx + 3] = 255; });
  return canvas;
}

function centred(img, size, fraction) {
  const inner = Math.round(size * fraction);
  const canvas = new Jimp(size, size, 0x00000000);
  canvas.composite(img.clone().contain(inner, inner), Math.round((size - inner) / 2), Math.round((size - inner) / 2));
  return canvas;
}

function monochrome(img) {
  const out = img.clone();
  out.scan(0, 0, out.bitmap.width, out.bitmap.height, function scan(_x, _y, idx) {
    const a = this.bitmap.data[idx + 3];
    this.bitmap.data[idx] = 255;
    this.bitmap.data[idx + 1] = 255;
    this.bitmap.data[idx + 2] = 255;
    this.bitmap.data[idx + 3] = a;
  });
  return out;
}

const icon = await load(ICON_MASTER, 'full app icon, square, >= 1024 px');
const mark = await load(SPLASH_MASTER, 'square splash mark, >= 1024 px');

if (checkOnly || process.exitCode) {
  if (!process.exitCode) console.log('Masters present and valid.');
  process.exit(process.exitCode || 0);
}

await write(flatten(icon, 1024), 'assets/icon.png');
await write(flatten(icon, 512), 'assets/store/play-icon-512.png');
// Adaptive icons are cropped by the launcher mask: keep the artwork inside the central 66%.
const adaptive = centred(icon, 1024, 0.66);
await write(adaptive, 'assets/android-adaptive-foreground.png');
await write(monochrome(adaptive), 'assets/android-icon-monochrome.png');
await write(centred(mark, 1024, 0.62), 'assets/splash-icon.png');
await write(flatten(icon, 48), 'assets/favicon.png');
console.log('Done. Point app.json icon / android.adaptiveIcon.foregroundImage / expo-splash-screen image at these files.');
