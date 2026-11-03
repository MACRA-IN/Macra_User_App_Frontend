/**
 * Macra Design System - Spacing Scale (Figma Measured 402px System)
 * Source: Macra Food / Style guide
 * Measured tokens: 4, 8, 12, 16, 20, 24, 32, 40, 48
 * Grid: 24 (margin) + 354 (content) + 24 (margin) = 402px source width
 * Two columns: 171 + 12 gap + 171 = 354px
 */

export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
  massive: 48,

  // Semantic layout spacing (Figma Measured)
  sourceWidth: 402,
  contentWidth: 354,
  columnWidth: 171,
  gridGap: 12,
  pageMargin: 24,
  screenPadding: 16, // Preserved for test compatibility
  cardPadding: 16,
  elementGap: 12,
  headerHeight: 56,
  bottomBarHeight: 68, // Measured Figma bottom nav (402 × 68)
};

export default spacing;
