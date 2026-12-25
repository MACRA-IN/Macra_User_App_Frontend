/**
 * AppText - the one text component.
 *
 * variant picks size / line height / tracking / family (Plus Jakarta Sans for
 * headings, Inter for the rest); weight (or a fontWeight inside style) picks the
 * bundled family for that weight. fontWeight itself is never sent to the native
 * text view: Android would fake-bold an already bold family.
 *
 * maxFontSizeMultiplier defaults to 1.3; pass fixedScale for badges, chips and
 * tab labels (1.0) so they never outgrow their pill.
 */

import React from 'react';
import { Text, StyleSheet, Platform } from 'react-native';
import { colors } from '../../theme';
import { resolveFontStyle, fontScale } from '../../theme/typeScale';

const HEADING_RECOLOR = new Set(
  [colors.primary, colors.forest, colors.forestGreen, colors.forestGreenDark, colors.textPrimary].filter(Boolean)
);

/** Pure style resolution (exported for tests). */
export function resolveTextStyle({ variant = 'body', weight, color, align, style } = {}) {
  const flat = StyleSheet.flatten(style) || {};
  const { resolved, kind } = resolveFontStyle({ variant, weight, flat });

  // Heading colour is charcoal unless a non-brand colour was chosen explicitly.
  const finalColor = kind === 'heading' && (!color || HEADING_RECOLOR.has(color))
    ? (colors.heading || '#1F1F1F')
    : (color ?? colors.textPrimary);

  return { color: finalColor, textAlign: align || 'left', ...resolved };
}

function AppText({
  children,
  variant = 'body',
  weight,
  color,
  align,
  numberOfLines,
  style,
  fixedScale = false,
  maxFontSizeMultiplier,
  ...rest
}) {
  const resolved = resolveTextStyle({ variant, weight, color, align, style });
  return (
    <Text
      numberOfLines={numberOfLines}
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? (fixedScale ? fontScale.fixed : fontScale.default)}
      style={[styles.base, resolved]}
      {...rest}
    >
      {children}
    </Text>
  );
}

export default React.memo(AppText);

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
