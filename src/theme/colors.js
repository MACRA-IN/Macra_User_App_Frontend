/**
 * MACRA — Official Design System Color Palette (Hot Pink, Off-White, Light Pink & Charcoal)
 * 
 * Visual Foundations:
 * - Hot Pink (#FF2D8D): Action / primary brand / primary buttons / highlights
 * - Off-White (#FFF6FA): App canvas background / surface base
 * - Light Pink (#FFD7E9): Subtle surfaces, chips, badges, and accents
 * - Charcoal (#1F1F1F): Headings and primary text for maximum legibility
 * - Card (#FFFFFF): Surface / on-action card
 * - Buttons: Hot Pink (#FF2D8D) background with pure White (#FFFFFF) text
 */

export const colors = {
  // Reference Swatches
  neonPink: '#FF2D8D',
  snow: '#FFF6FA',
  pastelPetal: '#FFD7E9',
  charcoal: '#1F1F1F',

  // Core Brand Tokens
  forest: '#FF2D8D',          // Action / primary brand / button background (Hot Pink)
  emeraldDark: '#D81A6A',     // Deep Hot Pink
  emerald: '#FF2D8D',         // Primary vibrant accent (Hot Pink)
  mintGlow: '#FFD7E9',        // Light Pink atmospheric highlight
  canvas: '#FFF6FA',          // App background (Off-White)
  card: '#FFFFFF',            // Surface / on-action card
  muted: '#5A5558',           // Secondary text
  body: '#1F1F1F',            // Body text (Charcoal)
  border: '#F2D6E3',          // Subtle Light Pink outlines
  borderSubtle: '#FCEEF5',    // Semantic alias
  softGreen: '#FFD7E9',       // Subtle surfaces, chips & badges (Light Pink)
  softGreenAlt: '#FFE8F2',    // Alternate subtle surface
  terracotta: '#FF2D8D',      // Accent
  critical: '#DC2626',        // Critical text
  warmStatus: '#FFE8F2',      // Status background

  // Modern Brand Semantic Aliases
  brandForest: '#FF2D8D',
  brandCanvas: '#FFF6FA',
  brandCard: '#FFFFFF',
  brandMuted: '#5A5558',
  brandBody: '#1F1F1F',
  brandBorder: '#F2D6E3',
  brandSoftGreen: '#FFD7E9',
  brandTerracotta: '#FF2D8D',
  brandCritical: '#DC2626',
  brandWarmStatus: '#FFE8F2',

  // Contemporary Palette Backward-Compatibility
  midnightNavy: '#1F1F1F',
  charcoalInk: '#2D282A',
  alabaster: '#FFF6FA',
  white: '#FFFFFF',
  royalSaffron: '#D97706',
  warmCoral: '#FF2D8D',
  subtleMint: '#FF2D8D',

  // Semantic mappings
  primary: '#FF2D8D',         // Primary action / brand (Hot Pink)
  primaryAction: '#FF2D8D',   // Action
  primaryHover: '#E01E72',
  primaryPressed: '#C4125E',
  primaryLight: '#FFD7E9',    // Light Pink
  primarySurface: '#FFD7E9',

  secondary: '#FFD7E9',       // Secondary / Light Pink
  secondaryLight: '#FFE8F2',
  secondaryMuted: '#5A5558',

  accent: '#FF2D8D',          // Accent token
  accentTerracotta: '#FF2D8D',
  accentHover: '#E01E72',
  accentPressed: '#C4125E',
  accentLight: '#FFD7E9',
  accentSoft: '#FFD7E9',
  accentSurface: '#FFE8F2',
  accentSecondary: '#FFD7E9',

  coral: '#FF2D8D',
  coralLight: '#FFE8F2',
  coralHover: '#E01E72',
  coralAccent: '#FF2D8D',
  coralSurface: '#FFE8F2',

  mint: '#FF2D8D',
  mintLight: '#FFE8F2',
  mintSurface: '#FFD7E9',
  teal: '#FF2D8D',
  tealLight: '#FFE8F2',
  tealSurface: '#FFD7E9',

  background: '#FFF6FA',      // App canvas background (Off-White)
  backgroundCanvas: '#FFF6FA',// Canvas
  surface: '#FFFFFF',         // Card surface
  surfaceElevated: '#FFFFFF',
  surfaceSecondary: '#FFD7E9',// Light Pink surface
  surfaceMuted: '#FFE8F2',
  surfaceAlt: '#FFF6FA',

  borderLight: '#F2D6E3',
  borderFocus: '#FF2D8D',

  heading: '#1F1F1F',         // Charcoal headings
  textPrimary: '#1F1F1F',     // High-readability charcoal text
  textSecondary: '#5A5558',   // Secondary text
  textMuted: '#6E686B',
  textInverse: '#FFFFFF',     // White text on buttons and dark surfaces
  textPlaceholder: 'rgba(140, 130, 134, 0.55)',

  buttonBackground: '#FF2D8D',// Primary Button background
  buttonText: '#FFFFFF',      // Button text strictly white

  success: '#15803D',
  successLight: '#DCFCE7',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  error: '#DC2626',
  errorCritical: '#B91C1C',
  errorLight: '#FEE2E2',
  info: '#FF2D8D',
  infoLight: '#FFE8F2',

  // Dietary Indicators
  veg: '#16A34A',
  nonVeg: '#DC2626',
  vegan: '#FF2D8D',
  protein: '#FF2D8D',
  carbs: '#B45309',
  fats: '#FFD7E9',
  calories: '#1F1F1F',

  // Overlays & Scrims
  overlay: 'rgba(255, 45, 141, 0.40)',
  backdrop: 'rgba(0, 0, 0, 0.65)',

  // Backward-compatible Aliases (Brand Mappings)
  forestGreen: '#FF2D8D',
  forestGreenDark: '#D81A6A',
  forestGreenLight: '#FF4D9B',
  forestGreenSurface: '#FFD7E9',
  brandGreen: '#FF2D8D',
  brandGreenLight: '#FFD7E9',
  brandGreenDark: '#D81A6A',
  warmIvory: '#FFF6FA',
  warmIvoryCard: '#FFFFFF',
  warmIvoryDark: '#FFD7E9',
  warmIvoryMuted: '#F2D6E3',
  sageGreen: '#FFD7E9',
  sageGreenLight: '#FFE8F2',
  sageGreenMedium: '#F2D6E3',
  sageGreenDark: '#B84B79',
  statusBackground: '#FFE8F2',
};

export default colors;
