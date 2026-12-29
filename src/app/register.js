/**
 * Registration Screen
 * New customer onboarding with First Name, Last Name, Gender (Optional), Phone (+91), and Optional Email.
 * Aligned with user design requirements:
 * - Removed Primary Culinary / Nutrition Goal section
 * - First Name and Last Name inputs
 * - Gender pill selector (Male, Female, Other, Prefer not to say)
 * - Modern, clean, contemporary Swiggy/Zomato style UI
 * - Plus Jakarta Sans for headings, Inter for body/inputs
 * - ZERO emojis (100% vector Lucide icons via AppIcon)
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import colors from '../theme/colors';
import spacing from '../theme/spacing';
import radius from '../theme/radius';
import shadows from '../theme/shadows';
import typography from '../theme/typography';
import { ScreenContainer, AppText, AppInput, AppLogo, AppIcon, PrimaryButton } from '../components';
import authRepository from '../repositories/authRepository';
import { setPendingAuth } from '../services/session/pendingAuthStore';
import useCustomerStore from '../store/useCustomerStore';
import { fontMetrics } from '../theme/typography';

const GENDER_OPTIONS = ['Male', 'Female', 'Other', 'Prefer not to say'];

export default function RegisterScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  // verified=1: the phone was just verified by OTP (new number). Only the profile is collected; no second OTP.
  const verifiedCustomer = useCustomerStore((state) => (params.verified === '1' && state.isAuthenticated ? state.customer : null));
  const isAlreadyLoggedIn = useCustomerStore(
    (state) => state.isAuthenticated && Boolean(state.authToken) && !state.customer?.isGuest
  );
  const isVerifiedMode = Boolean(verifiedCustomer);
  const fromSignIn = params.fromSignIn === '1';

  // If the customer is already logged in (and not completing first-time OTP profile setup),
  // take them straight home instead of asking for registration details again.
  useEffect(() => {
    if (isAlreadyLoggedIn && !isVerifiedMode) {
      router.replace('/home');
    }
  }, [isAlreadyLoggedIn, isVerifiedMode, router]);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    setError('');

    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();

    if (!cleanFirst) {
      setError('Please enter your first name.');
      return;
    }

    if (!cleanLast) {
      setError('Please enter your last name.');
      return;
    }

    const fullName = `${cleanFirst} ${cleanLast}`;
    const cleanEmail = email.trim();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address, or leave it empty.');
      return;
    }

    if (isVerifiedMode) {
      try {
        setLoading(true);
        await authRepository.register({
          name: fullName,
          email: cleanEmail,
          ...(gender ? { gender: String(gender).trim().toUpperCase().replace(/\s+/g, '_') } : {}),
        });
        useCustomerStore.getState().updateProfile({
          name: fullName,
          firstName: cleanFirst,
          lastName: cleanLast,
          email: cleanEmail,
          gender: gender || null,
        });
        // Send new users directly to Add Delivery Address (with top-right Skip button).
        router.replace(
          params.redirect
            ? String(params.redirect)
            : { pathname: '/address-edit', params: { onboarding: '1', returnTo: '/home' } }
        );
      } catch (err) {
        setError(err.message || 'Could not save your details. Please try again.');
      } finally {
        setLoading(false);
      }
      return;
    }

    const cleanedPhone = phone.trim().replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanedPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    try {
      setLoading(true);
      // Send the code first; the name and email are saved on the account right after the OTP is verified.
      const res = await authRepository.requestOtp(cleanedPhone);

      if (res.success) {
        setPendingAuth({
          phone: cleanedPhone,
          name: fullName,
          firstName: cleanFirst,
          lastName: cleanLast,
          gender: gender || '',
          email: email.trim(),
          isNewUser: true,
        });
        router.push('/otp');
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer
      scrollable
      safeArea
      showDesktopHeader={false}
      showDesktopFooter={false}
      contentContainerStyle={styles.container}
      footerStyle={styles.screenFooter}
      footer={
        <View style={styles.footerInner}>
          {/* Action Button */}
          <PrimaryButton
            title={isVerifiedMode ? 'Save and continue' : 'Continue to Verification'}
            onPress={handleRegister}
            loading={loading}
            size="large"
            style={styles.submitBtn}
          />

          {/* Bottom Switch to Login */}
          <View style={styles.footerRow}>
            <AppText variant="bodySmall" color={colors.textSecondary}>
              Already have an account?{' '}
            </AppText>
            <Pressable onPress={() => router.push('/login')} hitSlop={8}>
              <AppText variant="bodySmall" weight="bold" color={colors.accent}>
                Sign in
              </AppText>
            </Pressable>
          </View>

          {/* Skip / Continue as Guest Action */}
          <Pressable
            onPress={() => {
              useCustomerStore.getState().setGuestSession();
              router.replace('/home');
            }}
            style={styles.guestSkipBtn}
            hitSlop={12}
            accessibilityLabel="Continue as Guest"
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
              <AppText variant="bodySmall" weight="bold" color={colors.textSecondary} align="center">
                Skip / Continue as Guest
              </AppText>
              <AppIcon name="arrow-right" size={13} color={colors.textSecondary} style={{ marginLeft: 5 }} />
            </View>
          </Pressable>
        </View>
      }
    >
      {/* Top Navigation Row */}
      <View style={styles.topNavRow}>
        <View style={styles.topNavSide}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))}
            style={styles.backButton}
            hitSlop={12}
            accessibilityLabel="Go back"
          >
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
            <AppText variant="bodySmall" weight="bold" color={colors.primary} style={styles.backText}>
              Back
            </AppText>
          </Pressable>
        </View>
        <View style={styles.topNavCenter}>
          <AppLogo size="small" variant="dark" showIcon showTagline={false} />
        </View>
        <View style={styles.topNavSide} />
      </View>

      <View style={styles.contentBody}>
        {/* Title Header */}
        <View style={styles.header}>
          <AppText variant="hero" weight="heavy" color={colors.primary} style={styles.titleText}>
            Create Account
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={styles.subtitle}>
            {fromSignIn
              ? "No account found for this number — let's create one."
              : 'Join Macra to enjoy chef-prepared, clean meals made to your taste.'}
          </AppText>
        </View>

        {/* Input Form Card */}
        <View style={styles.formCard}>
          {/* First Name & Last Name (2-Column Responsive Row) */}
          <View style={styles.nameRow}>
            <View style={styles.nameColLeft}>
              <AppInput
                label="First Name *"
                value={firstName}
                onChangeText={(text) => {
                  setFirstName(text);
                  if (error) setError('');
                }}
                placeholder="Enter first name"
                autoCapitalize="words"
              />
            </View>
            <View style={styles.nameColRight}>
              <AppInput
                label="Last Name *"
                value={lastName}
                onChangeText={(text) => {
                  setLastName(text);
                  if (error) setError('');
                }}
                placeholder="Enter last name"
                autoCapitalize="words"
              />
            </View>
          </View>

          {/* Gender Selector (Optional) */}
          <View style={styles.genderSection}>
            <View style={styles.genderLabelRow}>
              <AppText variant="bodySmall" weight="medium" color={colors.textSecondary}>
                Gender
              </AppText>
              <AppText fixedScale variant="caption" color={colors.textMuted} style={styles.optionalTag}>
                (Optional)
              </AppText>
            </View>
            <View style={styles.genderPillsWrap}>
              {GENDER_OPTIONS.map((opt) => {
                const isSelected = gender === opt;
                return (
                  <Pressable
                    key={opt}
                    onPress={() => setGender(isSelected ? '' : opt)}
                    style={[
                      styles.genderPill,
                      isSelected ? styles.genderPillActive : styles.genderPillInactive,
                    ]}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <AppIcon
                      name={opt === 'Male' || opt === 'Female' ? 'user' : 'sparkles'}
                      size={13}
                      color={isSelected ? '#FFFFFF' : colors.textSecondary}
                    />
                    <AppText
                      variant="caption"
                      weight={isSelected ? 'bold' : 'medium'}
                      color={isSelected ? '#FFFFFF' : colors.textPrimary}
                    >
                      {opt}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Mobile Number with Indian +91 Badge (already verified in verified mode) */}
          {isVerifiedMode ? (
            <AppInput
              label="Mobile Number (verified)"
              value={String(verifiedCustomer?.phone || '').replace(/^\+?91/, '')}
              disabled
              leftIcon={
                <View style={styles.countryCodeBadge}>
                  <AppText variant="body" weight="bold" color={colors.primary}>
                    +91
                  </AppText>
                </View>
              }
            />
          ) : (
          <AppInput
            label="Mobile Number *"
            value={phone}
            onChangeText={(text) => {
              setPhone(text);
              if (error) setError('');
            }}
            placeholder="10-digit mobile number"
            keyboardType="phone-pad"
            maxLength={10}
            leftIcon={
              <View style={styles.countryCodeBadge}>
                <AppText variant="body" weight="bold" color={colors.primary}>
                  +91
                </AppText>
              </View>
            }
          />
          )}

          {/* Email Address (Optional) */}
          <AppInput
            label="Email Address (Optional)"
            value={email}
            onChangeText={setEmail}
            placeholder="name@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />

          {error ? (
            <View style={styles.errorBox}>
              <AppIcon name="alert" size={14} color={colors.error} />
              <AppText variant="caption" color={colors.error} style={styles.errorText}>
                {error}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.md,
    maxWidth: 500,
    alignSelf: 'center',
    width: '100%',
  },
  topNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  topNavSide: {
    width: 68,
    alignItems: 'flex-start',
  },
  topNavCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  backText: {
    marginLeft: 6,
    includeFontPadding: false,
    letterSpacing: 0.3,
  },
  contentBody: {
    flex: 1,
  },
  header: {
    marginBottom: spacing.lg,
  },
  titleText: {
    letterSpacing: -0.5,
  },
  subtitle: {
    marginTop: spacing.xs,
  },
  formCard: {
    backgroundColor: colors.surface,
    padding: spacing.cardPadding,
    borderRadius: 24,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.elevated,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  nameColLeft: {
    flex: 1,
    minWidth: 0,
    marginRight: spacing.xs,
  },
  nameColRight: {
    flex: 1,
    minWidth: 0,
    marginLeft: spacing.xs,
  },
  genderSection: {
    marginBottom: spacing.md,
    marginTop: spacing.xs,
  },
  genderLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  optionalTag: {
    ...fontMetrics('caption'),
  },
  genderPillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  genderPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  genderPillInactive: {
    backgroundColor: '#F8FAFC',
    borderColor: colors.borderLight,
  },
  countryCodeBadge: {
    borderRightWidth: 1,
    borderRightColor: colors.borderLight,
    paddingRight: spacing.sm,
    marginRight: spacing.xs,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    padding: spacing.sm,
    borderRadius: radius.md,
    marginTop: spacing.xs,
  },
  errorText: {
    flex: 1,
  },
  screenFooter: {
    backgroundColor: colors.background,
    borderTopWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  footerInner: {
    maxWidth: 500,
    alignSelf: 'center',
    width: '100%',
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.xs,
    paddingBottom: Platform.OS === 'ios' ? 12 : spacing.md,
  },
  submitBtn: {
    marginBottom: spacing.md,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: spacing.xs,
  },
  guestSkipBtn: {
    paddingVertical: spacing.xs,
    alignSelf: 'center',
    paddingBottom: spacing.xs,
  },
});
