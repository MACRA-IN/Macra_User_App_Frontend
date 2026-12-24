/**
 * Macra Design System - Typography
 *
 * Fonts are bundled with @expo-google-fonts and loaded in src/app/_layout.js.
 * Android cannot pick a weight from one family name, so every weight is its own
 * family (for example Inter_600SemiBold). Never combine fontFamily with fontWeight:
 * use AppText (variant + weight) or fontStyle()/fontFamilyFor() from this file.
 *
 * Headings: Plus Jakarta Sans. Body, numbers, buttons: Inter.
 */

// Per-weight subpaths: the package root would bundle all 36 Inter/Jakarta files (~12 MB).
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';

/** Passed to useFonts() in the root layout. */
export const fontAssets = {
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
};

import {
  fontFamilies,
  normalizeWeight,
  fontKindOf,
  fontWeightOf,
  fontFamilyFor,
  variants,
  variantAliases,
  resolveVariant,
  fontStyle,
  fontMetrics,
  fontScale,
} from './typeScale';

export {
  fontFamilies,
  normalizeWeight,
  fontKindOf,
  fontWeightOf,
  fontFamilyFor,
  variants,
  variantAliases,
  resolveVariant,
  fontStyle,
  fontMetrics,
  fontScale,
};

// Legacy tables kept for code that still reads them (derived from the scale).
const ALL_NAMES = [...Object.keys(variants), ...Object.keys(variantAliases)];
const table = (pick) => Object.fromEntries(ALL_NAMES.map((n) => [n, pick(resolveVariant(n))]));

export const typography = {
  fontAssets,
  fontFamilies,
  variants,
  fontScale,
  fontFamily: fontFamilies.body[400],
  bodyFontFamily: fontFamilies.body[400],
  headingFontFamily: fontFamilies.heading[700],
  sizes: table((v) => v.size),
  lineHeights: table((v) => v.lineHeight),
  letterSpacings: table((v) => v.letterSpacing),
  weights: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    heavy: '800',
  },
};

export default typography;
