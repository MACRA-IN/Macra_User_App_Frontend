const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', '..', 'store-readiness', 'ios', 'screenshots');
const ALLOWED = new Set(['1320x2868', '1290x2796', '1284x2778', '1242x2688', '1179x2556', '2064x2752', '2048x2732']);

function inspectPng(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 26 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  const colorType = buf[25];
  const hasAlpha = colorType === 4 || colorType === 6;
  return { w, h, hasAlpha };
}

if (!fs.existsSync(dir)) {
  console.log('No screenshots directory found:', dir);
  process.exit(0);
}

const files = fs.readdirSync(dir).filter((f) => /\.(png|jpe?g)$/i.test(f));
if (files.length === 0) {
  console.log('No screenshots dropped in', dir, 'yet.');
  process.exit(0);
}

let failed = false;
for (const file of files) {
  const full = path.join(dir, file);
  if (/\.png$/i.test(file)) {
    const info = inspectPng(full);
    if (!info) {
      console.error(`FAIL ${file}: invalid PNG`);
      failed = true;
      continue;
    }
    const dim = `${info.w}x${info.h}`;
    const okDim = ALLOWED.has(dim);
    console.log(`${okDim && !info.hasAlpha ? 'PASS' : 'FAIL'} ${file}: ${dim} alpha=${info.hasAlpha}`);
    if (!okDim || info.hasAlpha) failed = true;
  } else {
    console.log(`CHECK ${file}: JPEG (verify dimensions manually against README.md)`);
  }
}
if (failed) process.exit(1);
