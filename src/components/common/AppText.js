/**
 * AppText - Unified typography component (Figma Aligned)
 * Uses 'Plus Jakarta Sans' for Headings (hero, title1, title2, title3, h1, h2, h3)
 * and 'Inter' for Body and Normal Texts (bodyLarge, body, bodySmall, caption, tiny).
 * Features cross-platform font smoothing and proportional letter-spacings.
 */

import React from 'react';
import { Text, StyleSheet, Platform } from 'react-native';
import { colors, typography } from '../../theme';

export default function AppText({
  children,
  variant = 'body',
  weight = 'regular',
  color = colors.textPrimary,
  align = 'left',
  numberOfLines,
  style,
  ...rest
}) {
  const isHeading =
    variant === 'display' ||
    variant === 'hero' ||
    variant === 'title' ||
    variant === 'title1' ||
    variant === 'title2' ||
    variant === 'heading' ||
    variant === 'title3' ||
    variant === 'h1' ||
    variant === 'h2' ||
    variant === 'h3';

  const selectedFontFamily = isHeading
    ? typography.headingFontFamily
    : typography.bodyFontFamily;

  const fontSize = typography.sizes[variant] || typography.sizes.body;
  const lineHeight = typography.lineHeights[variant] || typography.lineHeights.body;
  const fontWeight = typography.weights[weight] || typography.weights.regular;
  const letterSpacing = typography.letterSpacings?.[variant] ?? 0;

  // Headings color is charcoal (#1F1F1F) unless explicitly assigned white or custom color
  const finalColor =
    isHeading &&
    (color === colors.primary ||
      color === colors.forest ||
      color === colors.forestGreen ||
      color === colors.forestGreenDark ||
      color === colors.textPrimary ||
      !color)
      ? (colors.heading || '#1F1F1F')
      : color;

  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        styles.base,
        {
          fontFamily: selectedFontFamily,
          fontSize,
          lineHeight,
          fontWeight,
          letterSpacing,
          color: finalColor,
          textAlign: align,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    includeFontPadding: false,
    ...Platform.select({
      web: {
        WebkitFontSmoothing: 'antialiased',
        MozOsxFontSmoothing: 'grayscale',
        textRendering: 'optimizeLegibility',
      },
    }),
  },
});
