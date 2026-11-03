/**
 * LoadingIndicator - Activity spinner with optional label and fullscreen backdrop
 */

import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { colors, spacing } from '../../theme';
import AppText from './AppText';

export default function LoadingIndicator({
  message = 'Loading...',
  size = 'large',
  color = colors.accent,
  fullscreen = false,
  style,
}) {
  return (
    <View
      style={[
        styles.container,
        fullscreen ? styles.fullscreen : styles.inline,
        style,
      ]}
    >
      <ActivityIndicator size={size} color={color} />
      {message ? (
        <AppText
          variant="body"
          weight="medium"
          color={colors.textSecondary}
          style={styles.message}
        >
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  inline: {
    flex: 1,
  },
  fullscreen: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
    zIndex: 999,
  },
  message: {
    marginTop: spacing.md,
    textAlign: 'center',
  },
});

