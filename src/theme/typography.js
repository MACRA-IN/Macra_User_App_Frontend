/**
 * Macra Design System - Professional Typography (Figma Style Guide Aligned)
 * Source: Macra Food / Style guide
 *
 * Measured specimens:
 * - Onboarding / Hero: Plus Jakarta Sans - 34 / 600 / 122% (41.48 px), tracking: -0.8
 * - Section Heading (H2): Jakarta Sans - 19 / 600 / Auto
 * - Body: Inter - 14 / 400 / 150% (21 px)
 * - Small Body / Details: Inter - 12 / 400 / 150% (18 px)
 * - Button / Actions: Inter - 14 / 600 / Auto
 */

import { Platform } from 'react-native';

const headingFontFamily = Platform.select({
  web: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  ios: '"Plus Jakarta Sans", -apple-system, "SF Pro Display", sans-serif',
  android: '"Plus Jakarta Sans", Roboto, sans-serif',
  default: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
});

const bodyFontFamily = Platform.select({
  web: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  ios: '"Inter", -apple-system, "SF Pro Text", sans-serif',
  android: '"Inter", Roboto, sans-serif',
  default: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
});

export const typography = {
  fontFamily: bodyFontFamily,
  headingFontFamily,
  bodyFontFamily,

  sizes: {
    hero: 34,          // Figma: 34px
    title1: 26,
    title2: 21,
    title3: 19,        // Figma Section heading: 19px
    h1: 34,            // Figma H1: 34px
    h2: 19,            // Figma H2: 19px
    h3: 16,
    bodyLarge: 16,
    body: 14,          // Figma Body: 14px
    bodySmall: 13,
    caption: 12,       // Figma Caption/details: 12px
    tiny: 10,
    button: 14,        // Figma Button: 14px
  },

  weights: {
    regular: '400',
    medium: '500',
    semibold: '600',   // Clean standard for buttons & headings
    bold: '600',       // Balanced emphasis
    heavy: '700',      // Refined from 800 to eliminate blunt AI-shouting typography
  },

  lineHeights: {
    hero: 41.5,        // Figma: 122% (41.48 px)
    title1: 34,
    title2: 28,
    title3: 25,
    h1: 41.5,
    h2: 25,
    h3: 22,
    bodyLarge: 24,
    body: 21,          // Figma: 150% (21 px)
    bodySmall: 19,
    caption: 18,       // Figma: 150% (18 px)
    tiny: 14,
    button: 20,
  },

  letterSpacings: {
    hero: -0.6,
    title1: -0.4,
    title2: -0.2,
    title3: -0.1,
    h1: -0.6,
    h2: -0.2,
    h3: 0,
    bodyLarge: 0,
    body: 0,
    bodySmall: 0,
    caption: 0,
    tiny: 0.2,
    button: 0,
  },
};

export default typography;
