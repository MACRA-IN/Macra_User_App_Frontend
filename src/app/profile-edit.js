/**
 * Edit Profile Screen
 * Figma reference: 96:2659
 * Edit customer details, avatar selection, and dietary goals with input validation.
 */

import React, { useState } from 'react';
import { View, StyleSheet, Pressable, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import { ScreenContainer, AppText, AppInput, AppIcon, PrimaryButton, SecondaryButton } from '../components';
import useCustomerStore from '../store/useCustomerStore';
import profileRepository from '../repositories/profileRepository';

const AVATAR_OPTIONS = ['sparkles', 'award', 'zap', 'package', 'utensils', 'heart'];

const DIETARY_GOALS = [
  'High Protein Nutrition',
  'Low Carb & Keto',
  'Balanced Macro Split',
  'Clean Plant Fuel',
  'Calorie Deficit Focus',
];

export default function ProfileEditScreen() {
  const router = useRouter();
  const { customer, updateProfile } = useCustomerStore();

  const [name, setName] = useState(customer?.name || '');
  const [email, setEmail] = useState(customer?.email || '');
  const [dietaryGoal, setDietaryGoal] = useState(customer?.dietaryPreference || DIETARY_GOALS[0]);
  const [selectedAvatar, setSelectedAvatar] = useState(customer?.avatarUri || 'sparkles');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSave = async () => {
    setErrorMsg('');

    if (!name.trim() || name.trim().length < 2) {
      setErrorMsg('Full name must be at least 2 characters.');
      return;
    }

    if (email && email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        setErrorMsg('Please enter a valid email address.');
        return;
      }
    }

    setIsSubmitting(true);
    const result = await profileRepository.updateProfile({
      name: name.trim(),
      email: email ? email.trim() : '',
      dietaryPreference: dietaryGoal,
      avatarUri: selectedAvatar,
    });
    setIsSubmitting(false);

    if (result.success) {
      updateProfile({
        name: name.trim(),
        email: email ? email.trim() : '',
        dietaryPreference: dietaryGoal,
        avatarUri: selectedAvatar,
      });
      setIsSuccess(true);
      setTimeout(() => {
        router.back();
      }, 700);
    } else {
      setErrorMsg(result.error || 'Failed to update profile.');
    }
  };

  return (
    <ScreenContainer scrollable safeArea contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <AppIcon name="close" size={14} color={colors.primary} />
          <AppText variant="bodySmall" weight="bold" color={colors.primary} style={{ marginLeft: 4 }}>
            Cancel
          </AppText>
        </Pressable>
        <AppText variant="h3" weight="bold" color={colors.primary}>
          Edit Profile
        </AppText>
        <View style={{ width: 60 }} />
      </View>

      {/* Avatar Picker Abstraction */}
      <View style={styles.avatarSection}>
        <View style={styles.avatarPreview}>
          <AppIcon name={selectedAvatar} size={32} color={colors.accent} />
          <View style={styles.avatarBadge}>
            <AppIcon name="edit" size={10} color="#FFFFFF" />
          </View>
        </View>
        <AppText variant="caption" color={colors.textSecondary} style={styles.avatarHint}>
          Choose your nutrition profile badge
        </AppText>

        <View style={styles.avatarRow}>
          {AVATAR_OPTIONS.map((item) => (
            <Pressable
              key={item}
              onPress={() => setSelectedAvatar(item)}
              style={[
                styles.avatarOption,
                selectedAvatar === item && styles.avatarOptionSelected,
              ]}
            >
              <AppIcon name={item} size={20} color={selectedAvatar === item ? colors.accent : colors.textMuted} />
            </Pressable>
          ))}
        </View>
      </View>

      {/* Error Message */}
      {errorMsg ? (
        <View style={styles.errorBanner}>
          <AppIcon name="alert" size={14} color={colors.error} />
          <AppText variant="caption" weight="bold" color={colors.error} style={{ marginLeft: 5, flex: 1 }}>
            {errorMsg}
          </AppText>
        </View>
      ) : null}

      {/* Success Feedback */}
      {isSuccess ? (
        <View style={styles.successBanner}>
          <AppIcon name="check" size={14} color={colors.primary} />
          <AppText variant="caption" weight="bold" color={colors.primary} style={{ marginLeft: 5, flex: 1 }}>
            Profile saved successfully!
          </AppText>
        </View>
      ) : null}

      {/* Form Fields */}
      <View style={styles.formCard}>
        <AppInput
          label="Full Name"
          value={name}
          onChangeText={(txt) => {
            setName(txt);
            setErrorMsg('');
          }}
          placeholder="Enter your full name"
          containerStyle={styles.inputContainer}
        />

        <AppInput
          label="Email Address (Optional)"
          value={email}
          onChangeText={(txt) => {
            setEmail(txt);
            setErrorMsg('');
          }}
          placeholder="name@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          containerStyle={styles.inputContainer}
        />

        {/* Read-only Mobile Number */}
        <View style={styles.readOnlyContainer}>
          <View style={styles.readOnlyLabelRow}>
            <AppText variant="caption" weight="bold" color={colors.textSecondary}>
              Registered Mobile Number
            </AppText>
            <View style={styles.lockedPill}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <AppIcon name="lock" size={10} color={colors.textMuted} />
                <AppText variant="tiny" color={colors.textMuted}>
                  Read-Only
                </AppText>
              </View>
            </View>
          </View>
          <View style={styles.readOnlyField}>
            <AppText variant="body" weight="medium" color={colors.textSecondary}>
              {customer?.phone || 'Not linked'}
            </AppText>
          </View>
          <AppText variant="caption" color={colors.textMuted} style={styles.readOnlyHint}>
            Your mobile number is tied to your account login and cannot be altered directly.
          </AppText>
        </View>

        {/* Dietary Goal Selector */}
        <View style={styles.goalSection}>
          <AppText variant="caption" weight="bold" color={colors.textSecondary} style={styles.goalLabel}>
            PRIMARY NUTRITIONAL GOAL
          </AppText>
          <View style={styles.goalsWrap}>
            {DIETARY_GOALS.map((goal) => {
              const isSelected = dietaryGoal === goal;
              return (
                <Pressable
                  key={goal}
                  onPress={() => setDietaryGoal(goal)}
                  style={[styles.goalChip, isSelected && styles.goalChipSelected]}
                >
                  <AppText
                    variant="caption"
                    weight={isSelected ? 'bold' : 'medium'}
                    color={isSelected ? colors.warmIvory : colors.textPrimary}
                  >
                    {goal}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsContainer}>
        <PrimaryButton
          title={isSubmitting ? 'Saving...' : 'Save Profile Changes'}
          onPress={handleSave}
          disabled={isSubmitting}
          style={styles.saveBtn}
        />
        <SecondaryButton
          title="Cancel"
          onPress={() => router.back()}
          variant="outline"
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.screenPadding,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingVertical: spacing.xs,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  avatarPreview: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.forestGreenSurface,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 2,
    borderColor: colors.forestGreen,
  },
  avatarEmoji: {
    fontSize: 40,
  },
  avatarBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  avatarHint: {
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  avatarRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  avatarOption: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  avatarOptionSelected: {
    borderColor: colors.forestGreen,
    backgroundColor: colors.forestGreenSurface,
  },
  avatarOptionEmoji: {
    fontSize: 22,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.errorLight,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.error,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.success,
  },
  formCard: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.xl,
  },
  inputContainer: {
    marginBottom: spacing.md,
  },
  readOnlyContainer: {
    marginBottom: spacing.lg,
  },
  readOnlyLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  lockedPill: {
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  readOnlyField: {
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  readOnlyHint: {
    marginTop: spacing.xxs,
  },
  goalSection: {
    marginTop: spacing.xs,
  },
  goalLabel: {
    marginBottom: spacing.sm,
    letterSpacing: 0.5,
  },
  goalsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  goalChip: {
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.xs,
  },
  goalChipSelected: {
    backgroundColor: colors.forestGreen,
    borderColor: colors.forestGreen,
  },
  actionsContainer: {
    gap: spacing.sm,
    marginBottom: spacing.xxl,
  },
  saveBtn: {
    width: '100%',
  },
});

