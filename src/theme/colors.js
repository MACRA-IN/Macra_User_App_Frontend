/**
 * Macra Food — Official Design System Color Palette (Neon Pink, Snow & Pastel Petal)
 * 
 * Visual Foundations:
 * - Neon Pink (#FF2B85): Action / primary brand / primary buttons / canopy / highlights
 * - Snow (#FFFBFC): App canvas background / surface base
 * - Pastel Petal (#FFCAE4): Subtle surfaces, chips, badges, and accents
 * - Card (#FFFFFF): Surface / on-action card
 * - Buttons: Neon Pink (#FF2B85) background with pure White (#FFFFFF) text
 * - Headings: Solid Black (#000000) for maximum legibility
 */

export const colors = {
  // Reference Swatches
  neonPink: '#FF2B85',
  snow: '#FFFBFC',
  pastelPetal: '#FFCAE4',

  // Core Brand Tokens (Neon Pink & Snow Brand Palette)
  forest: '#FF2B85',          // Action / primary brand / button background (Neon Pink)
  emeraldDark: '#D81A6A',     // Deep Neon Pink / canopy base
  emerald: '#FF2B85',         // Primary vibrant accent (Neon Pink)
  mintGlow: '#FFCAE4',        // Pastel Petal atmospheric highlight
  canvas: '#FFFBFC',          // App background (Snow)
  card: '#FFFFFF',            // Surface / on-action card
  muted: '#5A5558',           // Secondary text
  body: '#181516',            // Body text
  border: '#F2D6E3',          // Subtle Pastel Petal outlines
  borderSubtle: '#FCEEF5',    // Semantic alias
  softGreen: '#FFCAE4',       // Subtle surfaces, chips & badges (Pastel Petal)
  softGreenAlt: '#FFE8F2',    // Alternate subtle surface
  terracotta: '#FF2B85',      // Accent
  critical: '#DC2626',        // Critical text
  warmStatus: '#FFE8F2',      // Status background

  // Modern Brand Semantic Aliases
  brandForest: '#FF2B85',
  brandCanvas: '#FFFBFC',
  brandCard: '#FFFFFF',
  brandMuted: '#5A5558',
  brandBody: '#181516',
  brandBorder: '#F2D6E3',
  brandSoftGreen: '#FFCAE4',
  brandTerracotta: '#FF2B85',
  brandCritical: '#DC2626',
  brandWarmStatus: '#FFE8F2',

  // Contemporary Palette Backward-Compatibility
  midnightNavy: '#1E1B1D',
  charcoalInk: '#2D282A',
  alabaster: '#FFFBFC',
  white: '#FFFFFF',
  royalSaffron: '#D97706',
  warmCoral: '#FF2B85',
  subtleMint: '#FF2B85',

  // Semantic mappings
  primary: '#FF2B85',         // Primary action / brand (Neon Pink)
  primaryAction: '#FF2B85',   // Action
  primaryHover: '#E01E72',
  primaryPressed: '#C4125E',
  primaryLight: '#FFCAE4',    // Pastel Petal
  primarySurface: '#FFCAE4',

  secondary: '#FFCAE4',       // Secondary / Pastel Petal
  secondaryLight: '#FFE8F2',
  secondaryMuted: '#5A5558',

  accent: '#FF2B85',          // Accent token
  accentTerracotta: '#FF2B85',
  accentHover: '#E01E72',
  accentPressed: '#C4125E',
  accentLight: '#FFCAE4',
  accentSoft: '#FFCAE4',
  accentSurface: '#FFE8F2',
  accentSecondary: '#FFCAE4',

  coral: '#FF2B85',
  coralLight: '#FFE8F2',
  coralHover: '#E01E72',
  coralAccent: '#FF2B85',
  coralSurface: '#FFE8F2',

  mint: '#FF2B85',
  mintLight: '#FFE8F2',
  mintSurface: '#FFCAE4',
  teal: '#FF2B85',
  tealLight: '#FFE8F2',
  tealSurface: '#FFCAE4',

  background: '#FFFBFC',      // App canvas background (Snow)
  backgroundCanvas: '#FFFBFC',// Canvas
  surface: '#FFFFFF',         // Card surface
  surfaceElevated: '#FFFFFF',
  surfaceSecondary: '#FFCAE4',// Pastel Petal surface
  surfaceMuted: '#FFE8F2',
  surfaceAlt: '#FFFBFC',

  borderLight: '#F2D6E3',
  borderFocus: '#FF2B85',

  heading: '#000000',         // Solid black headings
  textPrimary: '#000000',     // High-readability solid black text
  textSecondary: '#5A5558',   // Secondary text
  textMuted: '#6E686B',
  textInverse: '#FFFFFF',     // White text on buttons and dark surfaces
  textPlaceholder: '#8C8286',

  buttonBackground: '#FF2B85',// Primary Button background
  buttonText: '#FFFFFF',      // Button text strictly white

  success: '#16A34A',
  successLight: '#DCFCE7',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  error: '#DC2626',
  errorCritical: '#B91C1C',
  errorLight: '#FEE2E2',
  info: '#FF2B85',
  infoLight: '#FFE8F2',

  // Dietary Indicators
  veg: '#16A34A',
  nonVeg: '#DC2626',
  vegan: '#FF2B85',
  protein: '#FF2B85',
  carbs: '#D97706',
  fats: '#FFCAE4',
  calories: '#181516',

  // Overlays & Scrims
  overlay: 'rgba(255, 43, 133, 0.40)',
  backdrop: 'rgba(0, 0, 0, 0.65)',

  // Backward-compatible Aliases (Brand Mappings)
  forestGreen: '#FF2B85',
  forestGreenDark: '#D81A6A',
  forestGreenLight: '#FF4D9B',
  forestGreenSurface: '#FFCAE4',
  brandGreen: '#FF2B85',
  brandGreenLight: '#FFCAE4',
  brandGreenDark: '#D81A6A',
  warmIvory: '#FFFBFC',
  warmIvoryCard: '#FFFFFF',
  warmIvoryDark: '#FFCAE4',
  warmIvoryMuted: '#F2D6E3',
  sageGreen: '#FFCAE4',
  sageGreenLight: '#FFE8F2',
  sageGreenMedium: '#F2D6E3',
  sageGreenDark: '#B84B79',
  statusBackground: '#FFE8F2',
};

export default colors;
