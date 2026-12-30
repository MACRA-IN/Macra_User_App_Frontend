/**
 * Macra Food — Unified Auth Sheet Component
 * Seamless in-context sliding modal for guest login & profile registration.
 *
 * Modes:
 * 1. 'login': Mobile number (+91) -> 4-digit OTP -> Instant Log In & Order Continuation
 * 2. 'signup': Mobile number (+91) -> 4-digit OTP -> Profile Details (First Name, Last Name, Gender)
 *
 * Complies with strict guidelines:
 * - ZERO emojis (100% vector Lucide icons via AppIcon)
 * - Typography: Plus Jakarta Sans for Headings, Inter for Body & Inputs
 * - Modern Swiggy/Zomato in-place sheet experience
 */

import React, { useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Modal,
  TextInput,
  Platform,
  useWindowDimensions,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import colors from '../../theme/colors';
import spacing from '../../theme/spacing';
import radius from '../../theme/radius';
import shadows from '../../theme/shadows';
import typography from '../../theme/typography';
import AppText from './AppText';
import AppIcon from './AppIcon';
import authRepository from '../../repositories/authRepository';
import useCustomerStore from '../../store/useCustomerStore';
import { fontMetrics, fontStyle } from '../../theme/typography';
import useKeyboardOverlap from '../../hooks/useKeyboardOverlap';
import { syncAccountData } from '../../services/session/accountSync';

const GENDER_OPTIONS = ['Male', 'Female', 'Other', 'Prefer not to say'];

export default function AuthSheet({ visible, onClose, onSuccess, initialPhone = '' }) {
  const { setCustomer } = useCustomerStore();

  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [step, setStep] = useState('phone'); // 'phone' | 'otp' | 'details'
  const [phone, setPhone] = useState(initialPhone);
  const [otp, setOtp] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // Keep the sheet (and the field being typed in) above the keyboard.
  const overlayRef = useRef(null);
  const keyboardOverlap = useKeyboardOverlap(overlayRef);
  const { height: windowHeight } = useWindowDimensions();
  const sheetMaxHeight = Math.max(240, (windowHeight - keyboardOverlap) * 0.9);

  const handleClose = () => {
    setError('');
    setStep('phone');
    if (onClose) onClose();
  };

  const handlePhoneContinue = async () => {
    if (loading) return;
    setError('');
    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    try {
      setLoading(true);
      await authRepository.requestOtp(cleanPhone);
      setOtp('');
      setStep('otp');
    } catch (err) {
      setError(err.message || 'Could not send the verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpVerify = async () => {
    setError('');
    if (!otp || otp.trim().length < 4) {
      setError('Please enter the 4-digit verification code.');
      return;
    }

    try {
      setLoading(true);
      const cleanPhone = phone.trim().replace(/\D/g, '');
      const res = await authRepository.verifyOtp(cleanPhone, otp.trim());

      if (res.success && res.customer) {
        // The verified number is signed in (or its account was just created) either way.
        setCustomer(res.customer, res.token, res.refreshToken || null);
        const rawName = String(res.customer.name || '').trim().toLowerCase();
        const hasExistingProfile =
          !res.isNewUser &&
          Boolean(rawName && !['member', 'customer', 'macra customer', 'macra member'].includes(rawName));

        // Load the account's saved addresses right away (the full login page does the same).
        syncAccountData({ applyDefaultAddress: false }).catch(() => {});

        if (res.isNewUser || !hasExistingProfile) {
          // Truly new user (or incomplete profile) — collect details.
          setStep('details');
        } else {
          if (authMode === 'signup') {
            Alert.alert(
              'You already have an account',
              `Welcome back, ${res.customer.name}! We’ve signed you in.`
            );
          }
          if (onSuccess) onSuccess(res.customer);
          handleClose();
        }
      } else {
        setError(res.error || 'Invalid code. Check the SMS and try again.');
      }
    } catch (err) {
      setError(err.message || 'Verification failed. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (loading) return;
    setError('');
    const fName = firstName.trim();
    const lName = lastName.trim();

    if (!fName) {
      setError('Please enter your first name.');
      return;
    }

    const fullName = lName ? `${fName} ${lName}` : fName;
    const { customer: signedIn, authToken } = useCustomerStore.getState();
    if (!signedIn || !authToken) {
      setError('Your session expired. Please verify your number again.');
      setStep('phone');
      return;
    }

    try {
      setLoading(true);
      await authRepository.register({ name: fullName, email: email.trim() });
    } catch (err) {
      setError(err.message || 'Could not save your details. Please try again.');
      setLoading(false);
      return;
    }
    setLoading(false);

    const customerRecord = {
      ...signedIn,
      name: fullName,
      firstName: fName,
      lastName: lName,
      gender: gender || null,
      email: email.trim() || signedIn.email || '',
      isGuest: false,
    };
    setCustomer(customerRecord, authToken || undefined, undefined);

    if (onSuccess) {
      onSuccess(customerRecord);
    }
    handleClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View
        ref={overlayRef}
        collapsable={false}
        style={[styles.sheetOverlay, { paddingBottom: keyboardOverlap }]}
      >
        <Pressable style={styles.sheetBackdrop} onPress={handleClose} />

        <View style={[styles.sheetContainer, { maxHeight: sheetMaxHeight }]}>
          <View style={styles.sheetHandle} />

          {/* Modal Header */}
          <View style={styles.sheetHeader}>
            <View style={{ flex: 1 }}>
              <AppText variant="h3" weight="bold" color={colors.primary}>
                {step === 'phone' && (authMode === 'login' ? 'Log in to Macra' : 'Create an Account')}
                {step === 'otp' && 'Verify Mobile Number'}
                {step === 'details' && 'Complete Your Profile'}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
                {step === 'phone' &&
                  (authMode === 'login'
                    ? 'Enter your mobile number to view orders and continue checkout'
                    : 'Enter your mobile number to register with Macra')}
                {step === 'otp' && `Enter 4-digit code sent to +91 ${phone}`}
                {step === 'details' && 'Enter your name to personalize healthy meals'}
              </AppText>
            </View>

            <Pressable
              onPress={handleClose}
              style={styles.sheetCloseBtn}
              hitSlop={8}
              accessibilityLabel="Close auth sheet"
            >
              <AppIcon name="close" size={16} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* Auth Mode Toggle Tabs (Log In / Sign Up) */}
          {step === 'phone' && (
            <View style={styles.authModeTabs}>
              <Pressable
                onPress={() => {
                  setAuthMode('login');
                  setError('');
                }}
                style={[styles.authModeTab, authMode === 'login' && styles.authModeTabActive]}
              >
                <AppText
                  variant="bodySmall"
                  weight="bold"
                  color={authMode === 'login' ? colors.primary : colors.textSecondary}
                >
                  Log In
                </AppText>
              </Pressable>

              <Pressable
                onPress={() => {
                  setAuthMode('signup');
                  setError('');
                }}
                style={[styles.authModeTab, authMode === 'signup' && styles.authModeTabActive]}
              >
                <AppText
                  variant="bodySmall"
                  weight="bold"
                  color={authMode === 'signup' ? colors.primary : colors.textSecondary}
                >
                  Sign Up
                </AppText>
              </Pressable>
            </View>
          )}

          {/* Step 1: Phone Entry */}
          {step === 'phone' && (
            <ScrollView
              style={styles.sheetBody}
              contentContainerStyle={{ paddingBottom: 16 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.phoneInputRow}>
                <View style={styles.countryCodeBadge}>
                  <AppText variant="body" weight="bold" color={colors.textPrimary}>
                    +91
                  </AppText>
                </View>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter 10-digit mobile number"
                  placeholderTextColor={colors.textPlaceholder}
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={phone}
                  onChangeText={(val) => {
                    setPhone(val);
                    if (error) setError('');
                  }}
                  autoFocus
                />
              </View>

              {error ? (
                <AppText variant="caption" color={colors.error} style={styles.errorText}>
                  {error}
                </AppText>
              ) : null}

              <Pressable
                onPress={handlePhoneContinue}
                disabled={loading}
                style={({ pressed }) => [
                  styles.primaryCtaBtn,
                  pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
                ]}
              >
                <AppText variant="button" weight="bold" color="#FFFFFF">
                  {authMode === 'login' ? 'Continue with Phone' : 'Continue to Verification'}
                </AppText>
                <AppIcon name="arrow-right" size={16} color="#FFFFFF" style={{ marginLeft: 6 }} />
              </Pressable>

              {/* Mode Switch Helper */}
              <View style={styles.switchAuthRow}>
                <AppText variant="caption" color={colors.textSecondary}>
                  {authMode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                </AppText>
                <Pressable
                  onPress={() => {
                    setAuthMode(authMode === 'login' ? 'signup' : 'login');
                    setError('');
                  }}
                  hitSlop={8}
                >
                  <AppText variant="caption" weight="bold" color={colors.accent}>
                    {authMode === 'login' ? 'Sign up' : 'Log in'}
                  </AppText>
                </Pressable>
              </View>

              <AppText variant="caption" color={colors.textSecondary} align="center" style={styles.termsText}>
                By continuing, you agree to our Terms of Service & Privacy Policy
              </AppText>
            </ScrollView>
          )}

          {/* Step 2: OTP Verification (4-box visual input synced to single autofill TextInput) */}
          {step === 'otp' && (
            <ScrollView
              style={styles.sheetBody}
              contentContainerStyle={{ paddingBottom: 16 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.otpBoxesRow}>
                {[0, 1, 2, 3].map((idx) => {
                  const char = otp[idx] || '';
                  const isActive = otp.length === idx || (idx === 3 && otp.length === 4);
                  return (
                    <View
                      key={idx}
                      style={[
                        styles.otpDigitBox,
                        isActive && { borderColor: colors.primary, borderWidth: 2 },
                        char && !isActive && { borderColor: colors.primaryLight },
                      ]}
                    >
                      <AppText variant="title2" weight="bold" color={colors.textPrimary}>
                        {char}
                      </AppText>
                    </View>
                  );
                })}
                <TextInput
                  style={styles.otpHiddenInput}
                  keyboardType="number-pad"
                  maxLength={4}
                  value={otp}
                  onChangeText={(val) => {
                    const digits = String(val || '').replace(/\D/g, '').slice(0, 4);
                    setOtp(digits);
                    if (error) setError('');
                  }}
                  textContentType={Platform.OS === 'ios' ? 'oneTimeCode' : undefined}
                  autoComplete={
                    Platform.OS === 'android'
                      ? 'sms-otp'
                      : Platform.OS === 'web'
                      ? 'one-time-code'
                      : undefined
                  }
                  importantForAutofill="yes"
                  autoFocus
                  accessibilityLabel="Enter 4-digit verification code"
                />
              </View>

              <View style={styles.otpMetaRow}>
                <Pressable onPress={() => setStep('phone')} hitSlop={8}>
                  <AppText variant="caption" weight="bold" color={colors.primary}>
                    Change Number
                  </AppText>
                </Pressable>
                <AppText variant="caption" color={colors.textSecondary}>
                  Enter the 4-digit code sent by SMS
                </AppText>
              </View>

              {error ? (
                <AppText variant="caption" color={colors.error} style={styles.errorText}>
                  {error}
                </AppText>
              ) : null}

              <Pressable
                onPress={handleOtpVerify}
                disabled={loading}
                style={({ pressed }) => [
                  styles.primaryCtaBtn,
                  pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
                ]}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <AppText variant="button" weight="bold" color="#FFFFFF">
                      {authMode === 'login' ? 'Verify & Log In' : 'Verify & Continue'}
                    </AppText>
                    <AppIcon name="arrow-right" size={16} color="#FFFFFF" style={{ marginLeft: 6 }} />
                  </>
                )}
              </Pressable>
            </ScrollView>
          )}

          {/* Step 3: Profile Details (Only in Sign Up Mode) */}
          {step === 'details' && (
            <ScrollView
              style={styles.scrollBody}
              contentContainerStyle={{ paddingBottom: 20 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* First Name & Last Name */}
              <View style={styles.formRow}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <AppText variant="caption" weight="bold" color={colors.textPrimary} style={styles.fieldLabel}>
                    First Name *
                  </AppText>
                  <TextInput
                    style={styles.standardInput}
                    placeholder="Enter first name"
                    placeholderTextColor={colors.textPlaceholder}
                    value={firstName}
                    onChangeText={(val) => {
                      setFirstName(val);
                      if (error) setError('');
                    }}
                    autoFocus
                  />
                </View>

                <View style={{ flex: 1, marginLeft: 8 }}>
                  <AppText variant="caption" weight="bold" color={colors.textPrimary} style={styles.fieldLabel}>
                    Last Name *
                  </AppText>
                  <TextInput
                    style={styles.standardInput}
                    placeholder="Enter last name"
                    placeholderTextColor={colors.textPlaceholder}
                    value={lastName}
                    onChangeText={(val) => {
                      setLastName(val);
                      if (error) setError('');
                    }}
                  />
                </View>
              </View>

              {/* Gender (Optional) */}
              <View style={styles.formGroup}>
                <View style={styles.labelWithOptional}>
                  <AppText variant="caption" weight="bold" color={colors.textPrimary} style={styles.fieldLabel}>
                    Gender
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary} style={{ ...fontMetrics('caption') }}>
                    (Optional)
                  </AppText>
                </View>
                <View style={styles.genderRow}>
                  {GENDER_OPTIONS.map((opt) => {
                    const isSelected = gender === opt;
                    return (
                      <Pressable
                        key={opt}
                        onPress={() => setGender(isSelected ? '' : opt)}
                        style={[
                          styles.genderPill,
                          isSelected && styles.genderPillActive,
                        ]}
                      >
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

              {/* Email Address (Optional) */}
              <View style={styles.formGroup}>
                <View style={styles.labelWithOptional}>
                  <AppText variant="caption" weight="bold" color={colors.textPrimary} style={styles.fieldLabel}>
                    Email Address
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary} style={{ ...fontMetrics('caption') }}>
                    (For invoices & updates)
                  </AppText>
                </View>
                <TextInput
                  style={styles.standardInput}
                  placeholder="name@example.com"
                  placeholderTextColor={colors.textPlaceholder}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>

              {error ? (
                <AppText variant="caption" color={colors.error} style={styles.errorText}>
                  {error}
                </AppText>
              ) : null}

              <Pressable
                onPress={handleSaveProfile}
                style={({ pressed }) => [
                  styles.primaryCtaBtn,
                  { minHeight: 50, paddingVertical: 12, paddingHorizontal: 18 },
                  pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
                ]}
              >
                <AppText variant="button" weight="bold" color="#FFFFFF" numberOfLines={1}>
                  Save & Continue
                </AppText>
                <AppIcon name="check" size={16} color="#FFFFFF" style={{ marginLeft: 6 }} />
              </Pressable>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(8, 13, 26, 0.6)',
  },
  sheetBackdrop: {
    flex: 1,
  },
  sheetContainer: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: Platform.OS === 'ios' ? spacing.xl : spacing.lg,
    ...shadows.elevated,
  },
  sheetHandle: {
    width: 44,
    height: 5,
    backgroundColor: colors.borderLight,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: spacing.sm,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    marginBottom: spacing.xs,
  },
  sheetCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },
  authModeTabs: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: radius.pill,
    padding: 3,
    marginBottom: spacing.md,
  },
  authModeTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  authModeTabActive: {
    backgroundColor: '#FFFFFF',
    ...shadows.subtle,
  },
  sheetBody: {
    paddingVertical: spacing.xs,
  },
  scrollBody: {
    paddingVertical: spacing.xs,
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceLight,
    height: 52,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  countryCodeBadge: {
    paddingHorizontal: spacing.md,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: colors.border,
    backgroundColor: '#F1F5F9',
  },
  textInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: spacing.md,
    ...fontStyle('bodyLarge', 400),
    color: colors.textPrimary,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none', outlineWidth: 0 } : {}),
  },
  primaryCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    height: 50,
    borderRadius: radius.md,
    marginTop: spacing.sm,
  },
  switchAuthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  termsText: {
    marginTop: spacing.sm + 4,
    ...fontMetrics('caption'),
  },
  otpBoxesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: spacing.sm,
    position: 'relative',
  },
  otpDigitBox: {
    flex: 1,
    height: 56,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    backgroundColor: '#FFF6FA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpHiddenInput: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.01,
  },
  otpInputBox: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceLight,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  otpTextInput: {
    ...fontStyle('title1', 700),
    textAlign: 'center',
    color: colors.primary,
    width: '100%',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none', outlineWidth: 0 } : {}),
  },
  otpMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    paddingHorizontal: 2,
  },
  fieldLabel: {
    marginBottom: 6,
    ...fontMetrics('caption'),
  },
  labelWithOptional: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  formGroup: {
    marginBottom: spacing.md,
  },
  standardInput: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...fontStyle('callout', 400),
    color: colors.textPrimary,
    backgroundColor: colors.surfaceLight,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none', outlineWidth: 0 } : {}),
  },
  genderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genderPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceLight,
  },
  genderPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  errorText: {
    marginBottom: spacing.xs,
    ...fontMetrics('caption'),
  },
});
