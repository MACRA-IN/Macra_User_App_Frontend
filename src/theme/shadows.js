/**
 * Macra Food — Enterprise Elevation & Shadows (Unslop Design Framework Aligned)
 * Replaces AI-looking colored glows with calm, neutral elevation tokens.
 * Light ramp: 0 1px 3px rgba(15, 23, 42, 0.04) for subtle items,
 * 0 2px 8px rgba(15, 23, 42, 0.05) for cards,
 * 0 8px 24px rgba(15, 23, 42, 0.07) for elevated floating sheets.
 */

import { Platform } from 'react-native';

const NEUTRAL_SHADOW = '#0F172A';

export const shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  subtle: Platform.select({
    ios: {
      shadowColor: NEUTRAL_SHADOW,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 3,
    },
    android: {
      elevation: 1,
    },
    default: {
      shadowColor: NEUTRAL_SHADOW,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 3,
    },
  }),
  // Clean neutral card shadow
  card: Platform.select({
    ios: {
      shadowColor: NEUTRAL_SHADOW,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
    android: {
      elevation: 2,
    },
    default: {
      shadowColor: NEUTRAL_SHADOW,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
  }),
  elevated: Platform.select({
    ios: {
      shadowColor: NEUTRAL_SHADOW,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.07,
      shadowRadius: 14,
    },
    android: {
      elevation: 4,
    },
    default: {
      shadowColor: NEUTRAL_SHADOW,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.07,
      shadowRadius: 14,
    },
  }),
  sheet: Platform.select({
    ios: {
      shadowColor: NEUTRAL_SHADOW,
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.08,
      shadowRadius: 20,
    },
    android: {
      elevation: 8,
    },
    default: {
      shadowColor: NEUTRAL_SHADOW,
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.08,
      shadowRadius: 20,
    },
  }),
  // Aliases for standard design tokens
  sm: Platform.select({
    ios: {
      shadowColor: NEUTRAL_SHADOW,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 3,
    },
    android: {
      elevation: 1,
    },
    default: {
      shadowColor: NEUTRAL_SHADOW,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 3,
    },
  }),
  md: Platform.select({
    ios: {
      shadowColor: NEUTRAL_SHADOW,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
    android: {
      elevation: 2,
    },
    default: {
      shadowColor: NEUTRAL_SHADOW,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
  }),
  lg: Platform.select({
    ios: {
      shadowColor: NEUTRAL_SHADOW,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.07,
      shadowRadius: 14,
    },
    android: {
      elevation: 4,
    },
    default: {
      shadowColor: NEUTRAL_SHADOW,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.07,
      shadowRadius: 14,
    },
  }),
};

export default shadows;
