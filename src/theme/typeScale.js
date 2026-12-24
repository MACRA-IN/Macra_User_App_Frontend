/**
 * Type scale and font-family resolution (pure; no font files). Tested in
 * tests/batch5-typography.test.mjs. typography.js adds the bundled font assets.
 */

export const fontFamilies = {
  heading: {
    400: 'PlusJakartaSans_500Medium',
    500: 'PlusJakartaSans_500Medium',
    600: 'PlusJakartaSans_600SemiBold',
    700: 'PlusJakartaSans_700Bold',
    800: 'PlusJakartaSans_800ExtraBold',
  },
  body: {
    400: 'Inter_400Regular',
    500: 'Inter_500Medium',
    600: 'Inter_600SemiBold',
    700: 'Inter_700Bold',
    800: 'Inter_700Bold',
  },
};

const WEIGHT_NAMES = {
  regular: 400,
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  heavy: 800,
  extrabold: 800,
  black: 800,
};

/** 'bold' | '700' | 700 -> 400..800 (rounded to a loaded weight). */
export function normalizeWeight(weight, fallback = 400) {
  if (weight == null || weight === '') return fallback;
  const named = WEIGHT_NAMES[String(weight).toLowerCase()];
  const n = named ?? Number(weight);
  if (!Number.isFinite(n)) return fallback;
  if (n <= 400) return 400;
  if (n >= 800) return 800;
  return Math.round(n / 100) * 100;
}

const FAMILY_KIND = Object.fromEntries(
  Object.entries(fontFamilies).flatMap(([kind, map]) => Object.values(map).map((f) => [f, kind]))
);

/** Which kind ('heading' | 'body') a family name belongs to, or null. */
export function fontKindOf(fontFamily) {
  if (!fontFamily) return null;
  if (FAMILY_KIND[fontFamily]) return FAMILY_KIND[fontFamily];
  if (/jakarta/i.test(fontFamily)) return 'heading';
  if (/inter/i.test(fontFamily)) return 'body';
  return null;
}

/** Weight encoded in a bundled family name (Inter_600SemiBold -> 600), or null. */
export function fontWeightOf(fontFamily) {
  const m = /_(\d)00[A-Za-z]*$/.exec(fontFamily || '');
  return m ? Number(m[1]) * 100 : null;
}

export function fontFamilyFor(kind = 'body', weight = 400) {
  const map = fontFamilies[kind] || fontFamilies.body;
  return map[normalizeWeight(weight)];
}

/**
 * The scale. size / lineHeight / default weight / letterSpacing.
 * Negative tracking only for display and titles.
 */
export const variants = {
  display: { kind: 'heading', size: 28, lineHeight: 34, weight: 800, letterSpacing: -0.5 },
  title1: { kind: 'heading', size: 22, lineHeight: 28, weight: 700, letterSpacing: -0.3 },
  title2: { kind: 'heading', size: 18, lineHeight: 24, weight: 700, letterSpacing: -0.2 },
  headline: { kind: 'heading', size: 16, lineHeight: 22, weight: 600, letterSpacing: 0 },
  bodyLarge: { kind: 'body', size: 16, lineHeight: 22, weight: 400, letterSpacing: 0 },
  body: { kind: 'body', size: 15, lineHeight: 22, weight: 400, letterSpacing: 0 },
  bodyStrong: { kind: 'body', size: 15, lineHeight: 22, weight: 600, letterSpacing: 0 },
  callout: { kind: 'body', size: 14, lineHeight: 20, weight: 500, letterSpacing: 0 },
  caption: { kind: 'body', size: 13, lineHeight: 18, weight: 400, letterSpacing: 0 },
  micro: { kind: 'body', size: 11, lineHeight: 14, weight: 400, letterSpacing: 0.1 },
  label: {
    kind: 'body', size: 11, lineHeight: 14, weight: 600, letterSpacing: 0.4, textTransform: 'uppercase',
  },
  price: {
    kind: 'body', size: 16, lineHeight: 22, weight: 700, letterSpacing: 0, fontVariant: ['tabular-nums'],
  },
  button: { kind: 'body', size: 16, lineHeight: 20, weight: 600, letterSpacing: 0 },
};

/** Older variant names used across the app, mapped onto the scale. */
export const variantAliases = {
  hero: 'display',
  h1: 'display',
  title: 'title1',
  h2: 'title2',
  title3: 'headline',
  heading: 'headline',
  h3: 'headline',
  bodySmall: 'caption',
  tiny: 'micro',
};

export function resolveVariant(name) {
  const key = variants[name] ? name : variantAliases[name];
  return variants[key] ? { name: key, ...variants[key] } : { name: 'body', ...variants.body };
}

/**
 * A complete text style for a variant, for StyleSheets of components that cannot
 * use AppText (TextInput, third-party). Optional weight overrides the default.
 */
export function fontStyle(variant = 'body', weight) {
  const v = resolveVariant(variant);
  const style = {
    fontFamily: fontFamilyFor(v.kind, weight ?? v.weight),
    fontSize: v.size,
    lineHeight: v.lineHeight,
    letterSpacing: v.letterSpacing,
  };
  if (v.textTransform) style.textTransform = v.textTransform;
  if (v.fontVariant) style.fontVariant = v.fontVariant;
  return style;
}

/**
 * Size, line height and tracking of a variant without a family, for modifier styles
 * that only resize text and must keep the weight chosen elsewhere.
 */
export function fontMetrics(variant = 'body') {
  const { fontFamily, ...metrics } = fontStyle(variant);
  return metrics;
}

/** Default and fixed font scaling caps (accessibility text size). */
export const fontScale = {
  default: 1.3,
  fixed: 1.0,
};

/**
 * Font part of AppText's style, from a flattened style object. Style wins over
 * props, as before: fontWeight in style > weight of a bundled family in style
 * (from fontStyle()) > weight prop > variant default. fontWeight is dropped:
 * the family already is the weight (Android would fake-bold it otherwise).
 */
export function resolveFontStyle({ variant = 'body', weight, flat = {} } = {}) {
  const v = resolveVariant(variant);
  const kind = fontKindOf(flat.fontFamily) || v.kind;
  const finalWeight = normalizeWeight(flat.fontWeight ?? fontWeightOf(flat.fontFamily) ?? weight, v.weight);
  const resolved = {
    fontSize: v.size,
    lineHeight: v.lineHeight,
    letterSpacing: v.letterSpacing,
    ...(v.textTransform ? { textTransform: v.textTransform } : null),
    ...(v.fontVariant ? { fontVariant: v.fontVariant } : null),
    ...flat,
    fontFamily: fontFamilyFor(kind, finalWeight),
  };
  delete resolved.fontWeight;
  // A bigger fontSize override without its own lineHeight must not clip glyphs.
  if (flat.fontSize && flat.lineHeight == null && resolved.lineHeight < flat.fontSize * 1.2) {
    resolved.lineHeight = Math.round(flat.fontSize * 1.3);
  }
  return { resolved, kind: v.kind };
}
