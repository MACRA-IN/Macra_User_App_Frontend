/**
 * Macra Food — Official Design System Color Palette (Figma Style Guide Aligned)
 * Source: Macra Food / Style guide (Customer Experience - 402px)
 *
 * Visual Foundations:
 * - Forest (#163E32): Action / primary text / primary brand
 * - Canvas (#F7F5EF): App background
 * - Card (#FFFFFF): Surface / on-action
 * - Muted (#59675E): Secondary text / placeholders
 * - Body (#183029): High-readability body text
 * - Border (#E3E6DD): Subtle outlines
 * - Soft green (#EAF0E6 / #EAF0E7): Subtle surfaces, chips & badges
 * - Terracotta (#E07945): Warm appetizing culinary accent
 * - Critical (#9C4524): Errors, alerts & warnings
 * - Warm status (#FAEDE4): Status backgrounds & banners
 */

export const colors = {
  // Official Figma Style Guide Core Tokens
  forest: '#163E32',          // Action / primary text
  canvas: '#F7F5EF',          // App background
  card: '#FFFFFF',            // Surface / on-action
  muted: '#59675E',           // Secondary text
  body: '#183029',            // Body text
  border: '#E3E6DD',          // Subtle outlines
  borderSubtle: '#E3E6DD',    // Semantic alias
  softGreen: '#EAF0E6',       // Subtle surface
  softGreenAlt: '#EAF0E7',    // Alternate subtle surface
  terracotta: '#E07945',      // Accent
  critical: '#9C4524',        // Critical text
  warmStatus: '#FAEDE4',      // Status background

  // Modern Brand Semantic Aliases
  brandForest: '#163E32',
  brandCanvas: '#F7F5EF',
  brandCard: '#FFFFFF',
  brandMuted: '#59675E',
  brandBody: '#183029',
  brandBorder: '#E3E6DD',
  brandSoftGreen: '#EAF0E6',
  brandTerracotta: '#E07945',
  brandCritical: '#9C4524',
  brandWarmStatus: '#FAEDE4',

  // Contemporary Palette Backward-Compatibility
  midnightNavy: '#0B132B',
  charcoalInk: '#1E293B',
  alabaster: '#F8FAFC',
  white: '#FFFFFF',
  royalSaffron: '#D97706',
  warmCoral: '#E11D48',
  subtleMint: '#059669',

  // Semantic mappings
  primary: '#0B132B',         // Backward compatible primary token
  primaryAction: '#163E32',   // Figma Forest action
  primaryHover: '#102F26',
  primaryPressed: '#0C231C',
  primaryLight: '#EAF0E6',
  primarySurface: '#EAF0E6',

  secondary: '#59675E',
  secondaryLight: '#E3E6DD',
  secondaryMuted: '#59675E',

  accent: '#D97706',          // Backward compatible accent token
  accentTerracotta: '#E07945',// Figma Terracotta
  accentHover: '#C25E34',
  accentPressed: '#A24A24',
  accentLight: '#FAEDE4',
  accentSoft: '#FAEDE4',
  accentSurface: '#FAEDE4',
  accentSecondary: '#E07945',

  coral: '#E11D48',
  coralLight: '#FFE4E6',
  coralHover: '#BE123C',
  coralAccent: '#FB7185',
  coralSurface: '#FFF1F2',

  mint: '#059669',
  mintLight: '#ECFDF5',
  mintSurface: '#F0FDF4',
  teal: '#163E32',
  tealLight: '#EAF0E6',
  tealSurface: '#EAF0E6',

  background: '#F8FAFC',      // Backward compatible canvas
  backgroundCanvas: '#F7F5EF',// Figma Canvas
  surface: '#FFFFFF',         // Card surface
  surfaceElevated: '#FFFFFF',
  surfaceSecondary: '#EAF0E6',// Figma Soft Green surface
  surfaceMuted: '#EAF0E6',
  surfaceAlt: '#F7F5EF',

  borderLight: '#E3E6DD',
  borderFocus: '#163E32',

  textPrimary: '#183029',     // Figma Body text
  textSecondary: '#59675E',   // Figma Muted text
  textMuted: '#59675E',
  textInverse: '#FFFFFF',
  textPlaceholder: '#59675E',

  success: '#059669',
  successLight: '#ECFDF5',
  warning: '#D97706',
  warningLight: '#FAEDE4',
  error: '#DC2626',
  errorCritical: '#9C4524',
  errorLight: '#FAEDE4',
  info: '#163E32',
  infoLight: '#EAF0E6',

  // Dietary Indicators
  veg: '#16A34A',
  nonVeg: '#9C4524',
  vegan: '#163E32',
  protein: '#E07945',
  carbs: '#D97706',
  fats: '#059669',
  calories: '#183029',

  // Overlays & Scrims
  overlay: 'rgba(22, 62, 50, 0.65)',
  backdrop: 'rgba(24, 48, 41, 0.70)',

  // Backward-compatible Aliases (Figma Brand Mappings)
  forestGreen: '#163E32',
  forestGreenDark: '#0C231C',
  forestGreenLight: '#235948',
  forestGreenSurface: '#EAF0E6',
  brandGreen: '#163E32',
  brandGreenLight: '#EAF0E6',
  brandGreenDark: '#0C231C',
  warmIvory: '#F7F5EF',
  warmIvoryCard: '#FFFFFF',
  warmIvoryDark: '#EAF0E6',
  warmIvoryMuted: '#E3E6DD',
  sageGreen: '#EAF0E6',
  sageGreenLight: '#EAF0E6',
  sageGreenMedium: '#E3E6DD',
  sageGreenDark: '#59675E',
  statusBackground: '#FAEDE4',
};

export default colors;
