/**
 * Macra Food — Elevation & Shadows (Figma Style Guide Measured)
 * Recipe: box-shadow: 0 2px 10px 0 rgba(22, 62, 50, 0.04)
 */

import { Platform } from 'react-native';

const FOREST_SHADOW = '#FF2B85';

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
      shadowColor: FOREST_SHADOW,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 4,
    },
    android: {
      elevation: 1,
    },
    default: {
      shadowColor: FOREST_SHADOW,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 4,
    },
  }),
  // Measured Figma card recipe: box-shadow: 0 2px 10px 0 rgba(22, 62, 50, 0.04)
  card: Platform.select({
    ios: {
      shadowColor: FOREST_SHADOW,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 10,
    },
    android: {
      elevation: 2,
    },
    default: {
      shadowColor: FOREST_SHADOW,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 10,
    },
  }),
  elevated: Platform.select({
    ios: {
      shadowColor: FOREST_SHADOW,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
    },
    android: {
      elevation: 4,
    },
    default: {
      shadowColor: FOREST_SHADOW,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
    },
  }),
  sheet: Platform.select({
    ios: {
      shadowColor: FOREST_SHADOW,
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.06,
      shadowRadius: 20,
    },
    android: {
      elevation: 8,
    },
    default: {
      shadowColor: FOREST_SHADOW,
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.06,
      shadowRadius: 20,
    },
  }),
};

export default shadows;
