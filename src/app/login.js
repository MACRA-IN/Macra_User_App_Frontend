/**
 * Macra Food — Customer Login Screen
 * Top-anchored mobile-first login matching Macra's Neon Pink (#FF2B85), Snow (#FFFBFC),
 * and Pastel Petal (#FFCAE4) colour palette, with label above field, clear validation,
 * lower nutrition promo strip, and bottom-pinned security note.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  TextInput,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
  Keyboard,
  InputAccessoryView,
  useWindowDimensions,
} from 'react-native';
import AppText from '../components/common/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import typography from '../theme/typography';
import {
  AUTH_COLORS,
  AuthBackdropCircles,
  AuthHeader,
  AuthPrimaryButton,
  AuthPromoStrip,
  AuthSecurityNote,
  BowlIllustration,
  CloseXIcon,
  AlertIcon,
} from '../components/auth/AuthPrimitives';
import authRepository from '../repositories/authRepository';
import useCustomerStore from '../store/useCustomerStore';
import useLocationStore from '../store/useLocationStore';

const PHONE_ACCESSORY_ID = 'macra-login-phone-accessory';
const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/;

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const phoneInputRef = useRef(null);
  const { width, height } = useWindowDimensions();
  const isCompactPhone = width <= 480;
  const isSmallPhone = width <= 375;
  const isShortViewport = height <= 760;

  const [phone, setPhone] = useState('');
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  // Start background location acquisition while user types phone number
  useEffect(() => {
    useLocationStore.getState().startBackgroundAcquisition();
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = () => setKeyboardVisible(true);
    const onHide = () => setKeyboardVisible(false);
    const subShow = Keyboard.addListener(showEvent, onShow);
    const subHide = Keyboard.addListener(hideEvent, onHide);
    return () => {
      subShow?.remove?.();
      subHide?.remove?.();
    };
  }, []);

  const cleanedPhone = phone.trim().replace(/\D/g, '');
  const isValidPhone = INDIAN_MOBILE_RE.test(cleanedPhone);

  const handleSendOtp = async () => {
    setError('');
    if (!isValidPhone) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    try {
      setLoading(true);
      const res = await authRepository.requestOtp(cleanedPhone);
      if (res.success) {
        router.push({
          pathname: '/otp',
          params: { phone: cleanedPhone, isNewUser: 'false' },
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to send verification code. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    useCustomerStore.getState().setGuestSession();
    router.replace('/home');
  };

  const handleBack = () => {
    try {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/home');
      }
    } catch (e) {
      router.replace('/home');
    }
  };

  const hideLowerDecor = keyboardVisible && isCompactPhone && height < 760;

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <StatusBar style="dark" translucent={false} backgroundColor={AUTH_COLORS.pageBg} />

      <ScrollView
        style={styles.rootScroll}
        contentContainerStyle={[
          styles.scrollContent,
          !isCompactPhone && styles.scrollContentDesktop,
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={[styles.column, !isCompactPhone && styles.columnDesktop]}>
          <AuthBackdropCircles />

          <AuthHeader
            onBack={handleBack}
            onSkip={handleSkip}
            topPadding={isCompactPhone ? Math.max(insets.top + 8, 16) : 20}
          />

          {/* Top-Anchored Headline & Subtext */}
          <View style={[styles.heroTextBlock, isSmallPhone && styles.heroTextBlockSmall]}>
            <AppText weight="bold" style={[styles.headline, isSmallPhone && styles.headlineSmall]}>
              Log in with your{'\n'}
              <AppText
                weight="bold"
                style={[styles.headline, isSmallPhone && styles.headlineSmall, styles.headlineAccent]}
              >
                mobile number
              </AppText>
            </AppText>

            <AppText style={[styles.subtext, isSmallPhone && styles.subtextSmall]}>
              We'll send a quick 4-digit code by SMS to get you started.
            </AppText>
          </View>

          {/* Form Card */}
          <View style={[styles.formCard, isSmallPhone && styles.formCardSmall]}>
            <AppText style={styles.fieldLabel}>Mobile number</AppText>

            <Pressable
              onPress={() => phoneInputRef.current?.focus?.()}
              style={[
                styles.inputRow,
                isSmallPhone && styles.inputRowSmall,
                focused && styles.inputRowFocused,
                Boolean(error) && styles.inputRowError,
              ]}
            >
              <View style={styles.countryBtn}>
                <AppText style={styles.countryText}>+91</AppText>
              </View>

              <TextInput
                ref={phoneInputRef}
                style={[styles.phoneInput, isSmallPhone && styles.phoneInputSmall]}
                value={phone}
                onChangeText={(text) => {
                  setPhone(text.replace(/\D/g, '').slice(0, 10));
                  if (error) setError('');
                }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                keyboardType="phone-pad"
                textContentType="telephoneNumber"
                autoComplete="tel"
                returnKeyType="done"
                onSubmitEditing={() => {
                  if (isValidPhone && !loading) handleSendOtp();
                }}
                maxLength={10}
                autoFocus={Platform.OS === 'web'}
                nativeID="macra-phone-input"
                inputAccessoryViewID={Platform.OS === 'ios' ? PHONE_ACCESSORY_ID : undefined}
                underlineColorAndroid="transparent"
                accessibilityLabel="Mobile number"
              />

              {phone.length > 0 && (
                <Pressable
                  onPress={() => {
                    setPhone('');
                    setError('');
                  }}
                  style={styles.clearTouchTarget}
                  accessibilityRole="button"
                  accessibilityLabel="Clear mobile number"
                >
                  <View style={styles.clearCircle}>
                    <CloseXIcon size={11} color="#FFFFFF" />
                  </View>
                </Pressable>
              )}
            </Pressable>

            {/* Helper / Error Row */}
            <View style={styles.helperRow}>
              {error ? (
                <>
                  <AlertIcon size={14} color={AUTH_COLORS.error} />
                  <AppText style={styles.errorHelperText}>{error}</AppText>
                </>
              ) : (
                <AppText style={styles.mutedHelperText}>
                  Enter your 10-digit Indian mobile number
                </AppText>
              )}
            </View>

            <AuthPrimaryButton
              title={loading ? 'Sending code...' : 'Continue'}
              onPress={handleSendOtp}
              disabled={!isValidPhone}
              loading={loading}
              compact={isSmallPhone || isShortViewport}
              style={{ marginBottom: 14 }}
            />

            <View style={styles.registerRow}>
              <AppText style={styles.registerLead}>New to Macra Food? </AppText>
              <Pressable
                onPress={() => router.push('/register')}
                hitSlop={10}
                accessibilityRole="link"
              >
                <AppText style={styles.registerLink}>Create an account</AppText>
              </Pressable>
            </View>

            <AppText style={styles.termsText}>
              By continuing, you agree to our{' '}
              <AppText style={styles.termsLink} onPress={() => router.push('/terms')}>
                Terms
              </AppText>{' '}
              and{' '}
              <AppText style={styles.termsLink} onPress={() => router.push('/privacy')}>
                Privacy Policy
              </AppText>
              .
            </AppText>
          </View>

          {/* Lower Nutrition Promo Strip */}
          {!hideLowerDecor && (
            <AuthPromoStrip
              badge={<BowlIllustration />}
              compact={isSmallPhone || isShortViewport}
              title="Clean nutrition, crafted fresh"
              description="Chef-prepared, macro-balanced bowls delivered hot from Macra cloud kitchens."
            />
          )}

          {/* Pinned Bottom Security Note */}
          <AuthSecurityNote
            text="Secure login. Your number is never shared."
            bottomPadding={Math.max(insets.bottom + 12, 20)}
          />
        </View>
      </ScrollView>

      {Platform.OS === 'ios' && (
        <InputAccessoryView nativeID={PHONE_ACCESSORY_ID}>
          <View style={styles.keyboardAccessoryBar}>
            <AppText style={styles.accessoryHint}>
              {isValidPhone ? '10 digits entered' : '+91 · Enter 10-digit mobile number'}
            </AppText>
            <Pressable
              onPress={() => Keyboard.dismiss()}
              hitSlop={10}
              style={styles.keyboardDoneBtn}
              accessibilityRole="button"
              accessibilityLabel="Done entering phone number"
            >
              <AppText style={styles.accessoryDoneText}>Done</AppText>
            </Pressable>
          </View>
        </InputAccessoryView>
      )}
    </KeyboardAvoidingView>
  );
}

const FONT_HEAD = typography.headingFontFamily;
const FONT_BODY = typography.bodyFontFamily;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: AUTH_COLORS.pageBg,
  },
  rootScroll: {
    flex: 1,
    backgroundColor: AUTH_COLORS.pageBg,
  },
  scrollContent: {
    flexGrow: 1,
  },
  scrollContentDesktop: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: 430,
    alignSelf: 'center',
    backgroundColor: AUTH_COLORS.pageBg,
    position: 'relative',
    overflow: 'hidden',
  },
  columnDesktop: {
    flex: 0,
    width: 396,
    minHeight: 700,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: AUTH_COLORS.border,
    shadowColor: '#780A3C',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.16,
    shadowRadius: 36,
    elevation: 8,
  },
  heroTextBlock: {
    paddingHorizontal: 20,
    paddingTop: 8,
    zIndex: 5,
  },
  heroTextBlockSmall: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  headline: {
    fontSize: 32,
    lineHeight: 36,
    fontWeight: '700',
    letterSpacing: -0.8,
    color: AUTH_COLORS.ink,
    fontFamily: FONT_HEAD,
    marginBottom: 8,
  },
  headlineSmall: {
    fontSize: 22,
    lineHeight: 32,
  },
  headlineAccent: {
    color: AUTH_COLORS.primary,
    fontFamily: FONT_HEAD,
    fontWeight: '700',
  },
  subtext: {
    fontSize: 14,
    lineHeight: 20,
    color: AUTH_COLORS.body,
    fontFamily: FONT_BODY,
    maxWidth: 310,
  },
  subtextSmall: {
    fontSize: 14,
    lineHeight: 19,
  },
  formCard: {
    marginHorizontal: 16,
    marginTop: 18,
    backgroundColor: AUTH_COLORS.cardBg,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: AUTH_COLORS.border,
    padding: 18,
    shadowColor: '#780A3C',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.14,
    shadowRadius: 32,
    elevation: 5,
    zIndex: 5,
  },
  formCardSmall: {
    marginHorizontal: 14,
    marginTop: 14,
    padding: 16,
    borderRadius: 22,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: AUTH_COLORS.label,
    fontFamily: FONT_HEAD,
    marginBottom: 8,
  },
  inputRow: {
    height: 56,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: AUTH_COLORS.border,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  inputRowSmall: {
    height: 52,
    borderRadius: 14,
  },
  inputRowFocused: {
    borderWidth: 2,
    borderColor: AUTH_COLORS.primary,
    shadowColor: AUTH_COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
  },
  inputRowError: {
    borderWidth: 2,
    borderColor: AUTH_COLORS.error,
  },
  countryBtn: {
    flexShrink: 0,
    height: '100%',
    paddingHorizontal: 15,
    backgroundColor: AUTH_COLORS.blushInput,
    borderRightWidth: 1.5,
    borderRightColor: AUTH_COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countryText: {
    fontSize: 14,
    fontWeight: '700',
    color: AUTH_COLORS.primary,
    fontFamily: FONT_HEAD,
  },
  phoneInput: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: '700',
    color: AUTH_COLORS.ink,
    fontFamily: FONT_HEAD,
    letterSpacing: 0.3,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none', width: 0, flexBasis: 0 } : {}),
  },
  phoneInputSmall: {
    fontSize: 16,
    paddingHorizontal: 12,
  },
  clearTouchTarget: {
    flexShrink: 0,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  clearCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#C5B8BF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 14,
    minHeight: 18,
  },
  mutedHelperText: {
    fontSize: 12,
    fontWeight: '500',
    color: AUTH_COLORS.muted,
    fontFamily: FONT_BODY,
  },
  errorHelperText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '600',
    color: AUTH_COLORS.error,
    fontFamily: FONT_BODY,
    flexShrink: 1,
  },
  registerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  registerLead: {
    fontSize: 14,
    color: AUTH_COLORS.body,
    fontFamily: FONT_BODY,
  },
  registerLink: {
    fontSize: 14,
    fontWeight: '700',
    color: AUTH_COLORS.primary,
    fontFamily: FONT_HEAD,
  },
  termsText: {
    fontSize: 12,
    lineHeight: 17,
    color: AUTH_COLORS.muted,
    textAlign: 'center',
    fontFamily: FONT_BODY,
  },
  termsLink: {
    fontWeight: '700',
    color: AUTH_COLORS.label,
    textDecorationLine: 'underline',
  },
  keyboardAccessoryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: AUTH_COLORS.border,
    paddingHorizontal: 16,
    height: 44,
  },
  accessoryHint: {
    fontSize: 12,
    color: AUTH_COLORS.body,
  },
  keyboardDoneBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: AUTH_COLORS.blushSoft,
  },
  accessoryDoneText: {
    fontSize: 12,
    fontWeight: '700',
    color: AUTH_COLORS.primary,
  },
});
