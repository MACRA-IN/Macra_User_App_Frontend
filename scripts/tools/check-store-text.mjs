#!/usr/bin/env node
/** Checks store listing text limits in store-readiness/store-listing/*.md (app name 30, subtitle 30, short 80, keywords 100 bytes, description 4000). */
import fs from 'node:fs';
import path from 'node:path';

const dir = path.join(process.cwd(), 'store-readiness', 'store-listing');
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const cell = (md, field) => {
  const row = md.split(/\r?\n/).find((line) => line.startsWith(`| ${field} |`));
  return row ? (row.match(/`([^`]+)`/) || [])[1] : undefined;
};
const android = read('android.md');
const ios = read('ios.md');
const description = (android.match(/Full description[^\n]*\n\n```\r?\n([\s\S]*?)```/) || [])[1] || '';
const checks = [
  ['Play app name', cell(android, 'App name'), 30, 'chars'],
  ['Play short description', cell(android, 'Short description'), 80, 'chars'],
  ['Play full description', description.trim(), 4000, 'chars'],
  ['iOS app name', cell(ios, 'App name'), 30, 'chars'],
  ['iOS subtitle', cell(ios, 'Subtitle'), 30, 'chars'],
  ['iOS keywords', cell(ios, 'Keywords'), 100, 'bytes'],
  ['iOS promotional text', cell(ios, 'Promotional text'), 170, 'chars'],
];
let failed = false;
for (const [name, text, limit, unit] of checks) {
  if (!text) { console.log(`MISSING ${name}`); failed = true; continue; }
  const size = unit === 'bytes' ? Buffer.byteLength(text, 'utf8') : [...text].length;
  const ok = size <= limit && !/macra food/i.test(text);
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${size}/${limit} ${unit}`);
}
process.exit(failed ? 1 : 0);
