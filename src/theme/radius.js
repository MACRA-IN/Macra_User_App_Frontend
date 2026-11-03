/**
 * Macra Design System - Border Radius Scale (Figma Measured)
 * Source: Macra Food / Style guide
 * - Common cards: padding 16px, radius 14 / 16 / 20 px depending on element
 * - Buttons & Inputs: 14px (r14)
 * - Food cards: 16px (r16)
 * - Stepper controls: 9px (r9)
 * - Switches & Common cards: 20px (r20)
 */

export const radius = {
  none: 0,
  xs: 4,
  sm: 8,
  stepper: 9,      // Stepper control: 80 × 44 - r9
  md: 12,
  button: 14,      // Actions: 354 × 52 - r14
  input: 14,       // Text entry: 354 × 52 - r14
  add: 14,         // Add button: 67 × 44 - r14
  search: 14,      // Search bar: 354 × 46 - r14
  lg: 16,
  foodCard: 16,    // Food card: 171 × 198 - r16
  xl: 20,
  card: 20,        // Common cards: r20
  switch: 20,      // Switch control: 42 × 26 - r20
  xxl: 28,
  pill: 9999,
  full: 9999,
};

export default radius;
