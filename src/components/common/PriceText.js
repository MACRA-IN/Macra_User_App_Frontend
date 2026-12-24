/**
 * PriceText - the one place prices are drawn.
 *
 * Current price: bold, tabular figures (digits keep their width while totals change).
 * Old price (originalAmount, only when higher): grey, struck through, after the price.
 * Amounts come from the server; this only formats them.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import AppText from './AppText';
import { colors } from '../../theme';
import { formatRupees, showsOriginal } from '../../utils/price';

export { formatRupees, showsOriginal };

export default function PriceText({
  amount,
  originalAmount,
  variant = 'price',
  weight = 'bold',
  color = colors.textPrimary,
  originalColor = colors.textMuted || '#8A8F98',
  prefix = '',
  style,
  numberOfLines = 1,
  ...rest
}) {
  const label = `${prefix}${formatRupees(amount)}`;
  const withOriginal = showsOriginal(amount, originalAmount);
  const tabular = { fontVariant: ['tabular-nums'] };

  const current = (
    <AppText variant={variant} weight={weight} color={color} numberOfLines={numberOfLines} style={[tabular, style]} {...rest}>
      {label}
    </AppText>
  );
  if (!withOriginal) return current;

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${label}, was ${formatRupees(originalAmount)}`}
    >
      {current}
      <AppText
        variant="caption"
        color={originalColor}
        numberOfLines={1}
        style={[tabular, styles.original]}
      >
        {formatRupees(originalAmount)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'nowrap',
  },
  original: {
    marginLeft: 6,
    textDecorationLine: 'line-through',
  },
});
