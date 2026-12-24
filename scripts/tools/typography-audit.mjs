#!/usr/bin/env node
/**
 * Typography audit: counts raw font style values (fontSize, fontWeight,
 * letterSpacing, lineHeight, fontFamily) written outside the theme (typography.js, typeScale.js) and AppText.
 *
 *   node scripts/tools/typography-audit.mjs            # summary by group
 *   node scripts/tools/typography-audit.mjs --files    # also per-file counts
 *   node scripts/tools/typography-audit.mjs --json     # machine readable
 *
 * Lines that end with `// typography-allow` are whitelisted special cases
 * (for example the OTP boxes) and are counted separately.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..');
const SRC = join(ROOT, 'src');
const SKIP = new Set([join(SRC, 'theme', 'typography.js'), join(SRC, 'theme', 'typeScale.js'), join(SRC, 'components', 'common', 'AppText.js')]);
const PROPS = ['fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'fontFamily'];
const RE = new RegExp(`\\b(${PROPS.join('|')})\\s*:`, 'g');

const GROUPS = [
  ['home + catalogue/product', /(app[\\/](\(tabs\)[\\/])?(home|menu|search|category|product|catalogue|meal|favorites)|features[\\/](home|catalog|menu|product)|components[\\/](home|product|menu|catalog))/i],
  ['cart + checkout + payment', /(cart|checkout|payment|coupon|tip)/i],
  ['orders', /(order|tracking|tracker|invoice|rating|review)/i],
  ['profile + settings + support', /(profile|settings|support|help|account|about|faq|notification|chat|referral|wallet)/i],
  ['auth + location', /(login|otp|auth|signup|location|address|map|onboarding|index\.js$)/i],
];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (/\.(js|jsx|ts|tsx)$/.test(name) && !SKIP.has(p)) out.push(p);
  }
  return out;
}

export function auditSource(text) {
  const counts = Object.fromEntries(PROPS.map((k) => [k, 0]));
  let allowed = 0;
  for (const line of text.split(/\r?\n/)) {
    const matches = [...line.matchAll(RE)];
    if (!matches.length) continue;
    if (/typography-allow/.test(line)) { allowed += matches.length; continue; }
    for (const m of matches) counts[m[1]] += 1;
  }
  const total = PROPS.reduce((s, k) => s + counts[k], 0);
  return { counts, total, allowed };
}

function groupOf(rel) {
  for (const [name, re] of GROUPS) if (re.test(rel)) return name;
  return 'shared / other';
}

const files = walk(SRC).map((p) => {
  const rel = relative(ROOT, p).split(sep).join('/');
  return { file: rel, group: groupOf(rel), ...auditSource(readFileSync(p, 'utf8')) };
}).filter((f) => f.total || f.allowed);

const groups = {};
for (const f of files) {
  const g = (groups[f.group] ||= { total: 0, allowed: 0, files: 0 });
  g.total += f.total; g.allowed += f.allowed; g.files += 1;
}
const grand = files.reduce((s, f) => s + f.total, 0);
const allowed = files.reduce((s, f) => s + f.allowed, 0);

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ total: grand, allowed, groups, files }, null, 2));
} else {
  console.log(`Raw font style values outside typography.js: ${grand} (whitelisted: ${allowed})`);
  for (const [name, g] of Object.entries(groups).sort((a, b) => b[1].total - a[1].total)) {
    console.log(`  ${name.padEnd(30)} ${String(g.total).padStart(5)}  in ${g.files} files${g.allowed ? `  (+${g.allowed} allowed)` : ''}`);
  }
  if (process.argv.includes('--files')) {
    for (const f of files.sort((a, b) => b.total - a.total)) console.log(`  ${String(f.total).padStart(4)}  ${f.file}`);
  }
}
