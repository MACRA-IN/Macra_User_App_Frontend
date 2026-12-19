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
    // Canonical 6-size scale (legacy aliases retained for full compatibility)
    display: 32,
    hero: 32,          // Display
    h1: 32,            // Display
    title: 22,
    title1: 22,        // Title
    title2: 22,        // Title
    heading: 16,
    title3: 16,        // Heading
    h2: 16,            // Heading
    h3: 16,            // Heading
    bodyLarge: 16,     // Heading/Large body
    body: 14,          // Body
    button: 14,        // Body
    caption: 12,       // Caption
    bodySmall: 12,     // Caption
    micro: 10,
    tiny: 10,          // Micro
  },

  weights: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    heavy: '700',
  },

  lineHeights: {
    display: 38,
    hero: 38,
    h1: 38,
    title: 28,
    title1: 28,
    title2: 28,
    heading: 22,
    title3: 22,
    h2: 22,
    h3: 22,
    bodyLarge: 22,
    body: 20,
    button: 20,
    caption: 17,
    bodySmall: 17,
    micro: 14,
    tiny: 14,
  },

  letterSpacings: {
    display: -0.6,
    hero: -0.6,
    h1: -0.6,
    title: -0.3,
    title1: -0.3,
    title2: -0.3,
    heading: -0.1,
    title3: -0.1,
    h2: -0.1,
    h3: -0.1,
    bodyLarge: 0,
    body: 0,
    button: 0,
    caption: 0,
    bodySmall: 0,
    micro: 0.2,
    tiny: 0.2,
  },
};

export default typography;
