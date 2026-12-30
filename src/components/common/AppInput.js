/**
 * AppInput - Standard input component (Figma Style Guide Measured)
 * Source: Macra Food / Style guide
 * Measured recipe:
 * min-height: 52px; padding: 15px; border: 1px solid #E3E6DD; border-radius: 14px;
 * Font: Inter 14px, color: #183029 (Body), placeholder: #59675E (Muted)
 */

import React, { useState } from 'react';
import { View, TextInput, StyleSheet, Pressable, Platform } from 'react-native';
import { colors, radius, spacing, typography } from '../../theme';
import AppText from './AppText';
import { fontMetrics, fontStyle } from '../../theme/typography';

export default function AppInput({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  helperText,
  secureTextEntry,
  keyboardType = 'default',
  autoCapitalize = 'none',
  leftIcon = null,
  rightIcon = null,
  onRightIconPress,
  disabled = false,
  multiline = false,
  numberOfLines = 1,
  style,
  inputStyle,
  ...rest
}) {
  const [isFocused, setIsFocused] = useState(false);

  const getBorderColor = () => {
    if (error) return colors.critical;
    if (isFocused) return colors.forest;
    return colors.border;
  };

  return (
    <View style={[styles.container, style]}>
      {label && (
        <AppText
          variant="caption"
          weight="medium"
          color={colors.muted}
          style={styles.label}
        >
          {label}
        </AppText>
      )}

      <View
        style={[
          styles.inputWrapper,
          {
            borderColor: getBorderColor(),
            borderWidth: isFocused || error ? 1.5 : 1,
            backgroundColor: disabled ? colors.softGreen : colors.card,
            minHeight: multiline ? (numberOfLines || 3) * 24 + 20 : 52,
            alignItems: multiline ? 'flex-start' : 'center',
          },
        ]}
      >
        {leftIcon && <View style={styles.leftIconWrapper}>{leftIcon}</View>}

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textPlaceholder}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          editable={!disabled}
          multiline={multiline}
          numberOfLines={numberOfLines}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={[
            styles.input,
            {
              color: disabled ? colors.muted : colors.body,
              textAlignVertical: multiline ? 'top' : 'center',
            },
            inputStyle,
          ]}
          {...rest}
        />

        {rightIcon && (
          <Pressable
            onPress={onRightIconPress}
            disabled={!onRightIconPress}
            style={styles.rightIconWrapper}
          >
            {rightIcon}
          </Pressable>
        )}
      </View>

      {error ? (
        <AppText variant="caption" color={colors.critical} style={styles.feedbackText}>
          {error}
        </AppText>
      ) : helperText ? (
        <AppText variant="caption" color={colors.muted} style={styles.feedbackText}>
          {helperText}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  label: {
    marginBottom: 6,
    ...fontMetrics('caption'),
  },
  inputWrapper: {
    flexDirection: 'row',
    borderRadius: radius.input, // Measured 14px
    borderWidth: 1,
    borderColor: colors.border,  // #E3E6DD
    backgroundColor: colors.card,// #FFFFFF
    paddingHorizontal: 15,       // Measured 15px
  },
  input: {
    flex: 1,
    ...fontStyle('callout', 400),
    paddingVertical: 12,
    backgroundColor: 'transparent',
    borderWidth: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none', outlineWidth: 0 } : {}),
  },
  leftIconWrapper: {
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rightIconWrapper: {
    marginLeft: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  feedbackText: {
    marginTop: 4,
    marginLeft: 4,
  },
});
