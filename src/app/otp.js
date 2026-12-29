/**
 * Macra Food — OTP Verification Screen
 * Top-anchored 4-digit SMS verification matching Macra's Neon Pink (#FF2B85), Snow (#FFFBFC),
 * and Pastel Petal (#FFCAE4) palette. Preserves single-input OS SMS autofill + real backend
 * OTP verification and shake animation on error.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  Platform,
  Animated,
  KeyboardAvoidingView,
  Keyboard,
  InputAccessoryView,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import AppText from '../components/common/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import typography from '../theme/typography';
import {
  AUTH_COLORS,
  AuthBackdropCircles,
  AuthHeader,
  AuthChip,
  AuthPrimaryButton,
  AuthPromoStrip,
  AuthSecurityNote,
  BagCheckIllustration,
  ShieldIcon,
  ClockIcon,
  AlertIcon,
} from '../components/auth/AuthPrimitives';
import authRepository from '../repositories/authRepository';
import apiClient from '../services/api/apiClient';
import useCustomerStore from '../store/useCustomerStore';
import useLocationStore from '../store/useLocationStore';
import realTimeLocationService from '../services/location/realTimeLocationService';
import networkService from '../services/network/networkService';
import { syncAccountData } from '../services/session/accountSync';
import {
  getPendingAuth,
  clearPendingAuth,
  sanitizeInternalRedirect,
} from '../services/session/pendingAuthStore';
import { fontMetrics, fontStyle } from '../theme/typography';

// The user service issues 4-digit codes (macra-userserver/src/modules/auth/otp.js).
const OTP_LENGTH = 4;
const RESEND_TIMEOUT_SECONDS = 30;
const OTP_ACCESSORY_ID = 'macra-otp-accessory';

export default function OtpScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const pending = getPendingAuth();
  const phone = pending?.phone || '';
  const pendingName = pending?.name || '';
  const pendingFirstName = pending?.firstName || '';
  const pendingLastName = pending?.lastName || '';
  const pendingEmail = pending?.email || '';
  const pendingGender = pending?.gender || '';
  const pendingRedirect = pending?.redirect || (typeof params.redirect === 'string' ? params.redirect : '');

  // Scrub any query parameters that may have been passed via a stale link on web.
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.search) {
      try {
        window.history.replaceState(null, '', window.location.pathname || '/otp');
      } catch {}
    }
  }, []);

  const verifiedRef = useRef(false);

  // Opened without a phone number (deep link, web refresh): start sign-in again.
  // Skip once OTP verification has succeeded so clearing pendingAuthStore never bounces back to /login.
  useEffect(() => {
    if (!phone && !verifiedRef.current) router.replace('/login');
  }, [phone, router]);

  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isCompactPhone = width <= 480;
  const isSmallPhone = width <= 375;
  const isShortViewport = height <= 760;

  const [otpCode, setOtpCode] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [secondsRemaining, setSecondsRemaining] = useState(RESEND_TIMEOUT_SECONDS);
  const [canResend, setCanResend] = useState(false);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const otpInputRef = useRef(null);
  const verifyingRef = useRef(false);
  const lastAutoSubmittedRef = useRef('');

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

  const setCustomer = useCustomerStore((state) => state.setCustomer);

  // Countdown timer for resend interaction
  useEffect(() => {
    let interval = null;
    if (secondsRemaining > 0) {
      interval = setInterval(() => {
        setSecondsRemaining((prev) => prev - 1);
      }, 1000);
    } else {
      setCanResend(true);
      if (interval) clearInterval(interval);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [secondsRemaining]);

  const triggerShake = () => {
    const useNative = Platform.OS !== 'web';
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: -8, duration: 55, useNativeDriver: useNative }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 55, useNativeDriver: useNative }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 55, useNativeDriver: useNative }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 55, useNativeDriver: useNative }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 55, useNativeDriver: useNative }),
    ]).start();
  };

  // Handle complete OTP string (manual entry, paste, and OS SMS autofill with leading zeroes preserved)
  const handleOtpChange = (text) => {
    setError('');
    const cleanText = String(text || '').replace(/\D/g, '').slice(0, OTP_LENGTH);
    setOtpCode(cleanText);
    if (cleanText.length < OTP_LENGTH) {
      lastAutoSubmittedRef.current = '';
      return;
    }
    if (cleanText.length === OTP_LENGTH && cleanText !== lastAutoSubmittedRef.current && !verifyingRef.current) {
      lastAutoSubmittedRef.current = cleanText;
      handleVerify(cleanText);
    }
  };

  // Web OTP API auto-read for supported mobile browsers (e.g. Chrome on Android)
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof navigator === 'undefined' || !('OTPCredential' in window)) {
      return undefined;
    }
    const controller = new AbortController();
    navigator.credentials
      ?.get?.({
        otp: { transport: ['sms'] },
        signal: controller.signal,
      })
      .then((otp) => {
        if (otp?.code) {
          handleOtpChange(otp.code);
        }
      })
      .catch(() => {
        // Ignored when aborted or unsupported by the browser.
      });
    return () => controller.abort();
  }, []);

  const handleVerify = async (codeOverride) => {
    if (verifyingRef.current || loading) return;
    setError('');
    const enteredCode = typeof codeOverride === 'string' ? codeOverride : otpCode;

    if (enteredCode.length < OTP_LENGTH) {
      setError(`Please enter the full ${OTP_LENGTH}-digit verification code.`);
      triggerShake();
      return;
    }

    if (!networkService.isConnected) {
      setError('No internet connection. Please connect to submit verification.');
      return;
    }

    verifyingRef.current = true;
    try {
      setLoading(true);
      const res = await authRepository.verifyOtp(phone, enteredCode);

      if (res.success && res.customer) {
        const enrichedCustomer = {
          ...res.customer,
          name: pendingName || res.customer.name || '',
          firstName: pendingFirstName || (pendingName ? pendingName.split(' ')[0] : res.customer.firstName || ''),
          lastName: pendingLastName || res.customer.lastName || '',
          email: pendingEmail || res.customer.email || '',
          gender: pendingGender || null,
        };
        setCustomer(enrichedCustomer, res.token, res.refreshToken || null);

        // Record implicit acceptance of Terms & Privacy Policy shown on sign-in.
        Promise.allSettled([
          apiClient.put('/users/me/privacy-consent', {
            consentType: 'TERMS',
            consentVersion: 'v1.0',
            accepted: true,
          }),
          apiClient.put('/users/me/privacy-consent', {
            consentType: 'PRIVACY',
            consentVersion: 'v1.0',
            accepted: true,
          }),
        ]).catch(() => {});

        // Only save sign-up details when creating a brand-new account; never overwrite an existing user's profile.
        if (res.isNewUser && (pendingName || pendingEmail || pendingGender)) {
          try {
            const normalizedGender = pendingGender
              ? String(pendingGender).trim().toUpperCase().replace(/\s+/g, '_')
              : undefined;
            await authRepository.register({
              name: pendingName,
              email: pendingEmail,
              ...(normalizedGender ? { gender: normalizedGender } : {}),
            });
          } catch (saveError) {
            console.warn('[OTP] Could not save sign-up details:', saveError?.message);
          }
        }

        const profileName = String(res.customer?.name || pendingName || '').trim().toLowerCase();
        const profileIncomplete = !profileName || ['macra customer', 'member', 'customer', 'guest diner'].includes(profileName);
        verifiedRef.current = true;
        if ((res.isNewUser && !pendingName) || profileIncomplete) {
          clearPendingAuth();
          router.replace({
            pathname: '/register',
            params: { verified: '1', fromSignIn: '1' },
          });
          return;
        }

        const { defaultAddress: defaultAddr } = await syncAccountData({ applyDefaultAddress: false });

        if (pendingRedirect) {
          clearPendingAuth();
          router.replace(sanitizeInternalRedirect(pendingRedirect));
          return;
        }

        if (defaultAddr && defaultAddr.latitude != null) {
          useLocationStore.getState().setDeliveryFromSaved(defaultAddr);
          useCustomerStore.getState().setSelectedAddress(defaultAddr);
          clearPendingAuth();
          router.replace('/home');
          return;
        }

        const locState = useLocationStore.getState();
        let liveFix = locState.deviceLocation || locState.liveLocation || locState.cachedLocation;

        if (!liveFix) {
          const fresh = await realTimeLocationService.getCurrentPosition();
          if (fresh?.success && fresh.coords) {
            liveFix = {
              latitude: fresh.coords.latitude,
              longitude: fresh.coords.longitude,
              accuracy: fresh.coords.accuracy || 20,
            };
            useLocationStore.getState().setDeviceLocation(liveFix);
          }
        }

        if (liveFix) {
          let addressInfo = locState.resolvedAddress;
          if (!addressInfo) {
            addressInfo = await useLocationStore
              .getState()
              .reverseGeocodeWithCache(liveFix.latitude, liveFix.longitude);
          }

          const area = addressInfo?.area || addressInfo?.city || 'Current location';
          const formattedAddress =
            addressInfo?.formattedAddress || [addressInfo?.area, addressInfo?.city].filter(Boolean).join(', ') || 'Current location';

          useLocationStore.getState().setDeliveryLocation({
            id: 'loc_gps_' + Date.now(),
            source: 'device',
            label: 'Current Location',
            area,
            city: addressInfo?.city || '',
            pincode: addressInfo?.pincode || '',
            street: addressInfo?.street || '',
            addressLine: formattedAddress,
            formattedAddress,
            latitude: liveFix.latitude,
            longitude: liveFix.longitude,
            accuracyMeters: Math.round(liveFix.accuracy || 20),
          });
          useLocationStore.getState().resetConfirmCard();
        }

        clearPendingAuth();
        router.replace('/home');
      } else {
        setError(res.error || "That code doesn't look right. Try again.");
        triggerShake();
      }
    } catch (err) {
      setError(err.message || "That code doesn't look right. Try again.");
      triggerShake();
    } finally {
      verifyingRef.current = false;
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!canResend) return;
    try {
      setError('');
      setOtpCode('');
      lastAutoSubmittedRef.current = '';
      setCanResend(false);
      setSecondsRemaining(RESEND_TIMEOUT_SECONDS);
      await authRepository.requestOtp(phone);
      otpInputRef.current?.focus?.();
    } catch (err) {
      setError('Failed to resend code. Please wait a moment.');
      setCanResend(true);
    }
  };

  const handleBack = () => {
    clearPendingAuth();
    try {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/login');
      }
    } catch (e) {
      router.replace('/login');
    }
  };

  const hideLowerDecor = keyboardVisible && isCompactPhone && height < 760;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" translucent={false} backgroundColor={AUTH_COLORS.pageBg} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardContainer}
      >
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
              topPadding={isCompactPhone ? Math.max(insets.top + 8, 16) : 20}
            />

            {/* Top-Anchored Headline & Phone Row */}
            <View style={[styles.heroTextBlock, isSmallPhone && styles.heroTextBlockSmall]}>
              <AuthChip
                label="SMS verification"
                icon={<ShieldIcon size={13} color={AUTH_COLORS.deepPink} />}
                style={{ marginBottom: 12 }}
              />

              <AppText weight="bold" style={[styles.headline, isSmallPhone && styles.headlineSmall]}>
                Enter <AppText weight="bold" style={[styles.headline, isSmallPhone && styles.headlineSmall, styles.headlineAccent]}>verification</AppText>
                {'\n'}code
              </AppText>

              <AppText style={styles.subtext}>We sent a 4-digit code to</AppText>

              <View style={styles.phoneEditRow}>
                <AppText style={styles.phoneNumberText}>+91 {phone}</AppText>
                <Pressable
                  onPress={handleBack}
                  style={({ pressed }) => [styles.editPillBtn, pressed && { opacity: 0.8 }]}
                  accessibilityRole="button"
                  accessibilityLabel="Edit mobile number"
                >
                  <AppText fixedScale style={styles.editPillText}>Edit</AppText>
                </Pressable>
              </View>
            </View>

            {/* Form Card */}
            <View style={[styles.formCard, isSmallPhone && styles.formCardSmall]}>
              <AppText style={styles.fieldLabel}>Verification code</AppText>

              {/* Single logical TextInput controlling 4 bottom-bordered visual cells (SMS autofill + leading zeros) */}
              <Pressable
                onPress={() => otpInputRef.current?.focus?.()}
                style={styles.otpCompositeWrap}
                accessibilityLabel="Enter 4-digit verification code"
              >
                <TextInput
                  ref={otpInputRef}
                  value={otpCode}
                  onChangeText={handleOtpChange}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  keyboardType="number-pad"
                  maxLength={OTP_LENGTH}
                  textContentType={Platform.OS === 'ios' ? 'oneTimeCode' : undefined}
                  autoComplete={
                    Platform.OS === 'android'
                      ? 'sms-otp'
                      : Platform.OS === 'web'
                      ? 'one-time-code'
                      : undefined
                  }
                  importantForAutofill="yes"
                  editable={!loading}
                  caretHidden
                  autoFocus
                  nativeID="macra-otp-input"
                  inputAccessoryViewID={Platform.OS === 'ios' ? OTP_ACCESSORY_ID : undefined}
                  style={styles.hiddenLogicalOtpInput}
                />

                <Animated.View
                  style={[styles.boxesGrid, { transform: [{ translateX: shakeAnim }] }]}
                  pointerEvents="none"
                >
                  {Array.from({ length: OTP_LENGTH }).map((_, index) => {
                    const digit = otpCode[index] || '';
                    const activeIdx = Math.min(otpCode.length, OTP_LENGTH - 1);
                    const isActive =
                      inputFocused &&
                      (index === otpCode.length || (otpCode.length === OTP_LENGTH && index === activeIdx));
                    const hasValue = digit.length > 0;

                    return (
                      <View
                        key={index}
                        style={[
                          styles.otpCell,
                          isSmallPhone && styles.otpCellSmall,
                          (isActive || hasValue) && styles.otpCellActive,
                          Boolean(error) && styles.otpCellError,
                        ]}
                      >
                        <AppText fixedScale style={[styles.otpDigit, isSmallPhone && styles.otpDigitSmall]}>{digit}</AppText>
                      </View>
                    );
                  })}
                </Animated.View>
              </Pressable>

              {/* Wrong Code Error */}
              {error ? (
                <View style={styles.errorRow}>
                  <AlertIcon size={14} color={AUTH_COLORS.error} />
                  <AppText style={styles.errorText}>{error}</AppText>
                </View>
              ) : null}

              {/* Resend Countdown / Action */}
              <View style={styles.timerRow}>
                {canResend ? (
                  <Pressable
                    onPress={handleResendOtp}
                    hitSlop={10}
                    accessibilityRole="button"
                    style={styles.resendTouchTarget}
                  >
                    <AppText style={styles.resendBtnText}>Resend code</AppText>
                  </Pressable>
                ) : (
                  <View style={styles.timerInline}>
                    <ClockIcon size={14} color={AUTH_COLORS.muted} />
                    <AppText style={styles.timerLabel}>
                      Resend code in{' '}
                      <AppText style={styles.timerCountdown}>
                        00:{secondsRemaining < 10 ? `0${secondsRemaining}` : secondsRemaining}
                      </AppText>
                    </AppText>
                  </View>
                )}
              </View>

              <AuthPrimaryButton
                title={loading ? 'Verifying code...' : 'Verify and continue'}
                onPress={() => handleVerify()}
                disabled={otpCode.length < OTP_LENGTH}
                loading={loading}
                compact={isSmallPhone || isShortViewport}
              />
            </View>

            {/* Lower Info Strip */}
            {!hideLowerDecor && (
              <AuthPromoStrip
                badge={<BagCheckIllustration />}
                compact={isSmallPhone || isShortViewport}
                title="Fresh kitchen order ready"
                description="Once verified, your nearest Macra Pod kitchen and live delivery tracking unlock right away."
              />
            )}

            {/* Pinned Bottom Security Note */}
            <AuthSecurityNote
              text="Never share this code with anyone."
              bottomPadding={Math.max(insets.bottom + 12, 20)}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {Platform.OS === 'ios' && (
        <InputAccessoryView nativeID={OTP_ACCESSORY_ID}>
          <View style={styles.keyboardAccessoryBar}>
            <AppText style={styles.accessoryHint}>Enter {OTP_LENGTH}-digit verification code</AppText>
            <Pressable
              onPress={() => Keyboard.dismiss()}
              hitSlop={10}
              style={styles.keyboardDoneBtn}
              accessibilityRole="button"
              accessibilityLabel="Done entering code"
            >
              <AppText style={styles.accessoryDoneText}>Done</AppText>
            </Pressable>
          </View>
        </InputAccessoryView>
      )}
    </View>
  );
}

const FONT_HEAD = typography.headingFontFamily;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: AUTH_COLORS.pageBg,
  },
  keyboardContainer: {
    flex: 1,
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
    ...fontStyle('display', 700),
    color: AUTH_COLORS.ink,
    marginBottom: 8,
  },
  headlineSmall: {
    ...fontMetrics('title1'),
  },
  headlineAccent: {
    color: AUTH_COLORS.primary,
    fontWeight: '700',
    fontFamily: FONT_HEAD,
  },
  subtext: {
    ...fontStyle('callout', 400),
    color: AUTH_COLORS.body,
    marginBottom: 6,
  },
  phoneEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  phoneNumberText: {
    ...fontStyle('headline', 700),
    color: AUTH_COLORS.ink,
  },
  editPillBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: AUTH_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#780A3C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 2,
  },
  editPillText: {
    ...fontStyle('callout', 700),
    color: AUTH_COLORS.primary,
  },
  formCard: {
    marginHorizontal: 16,
    marginTop: 16,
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
    marginTop: 12,
    padding: 16,
    borderRadius: 22,
  },
  fieldLabel: {
    ...fontStyle('caption', 700),
    color: AUTH_COLORS.label,
    marginBottom: 10,
  },
  otpCompositeWrap: {
    position: 'relative',
    width: '100%',
  },
  hiddenLogicalOtpInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.02,
    ...fontMetrics('title1'),
    zIndex: 2,
  },
  boxesGrid: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  otpCell: {
    flex: 1,
    minWidth: 0,
    maxWidth: 54,
    height: 54,
    backgroundColor: AUTH_COLORS.blushInput,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderBottomWidth: 2.5,
    borderBottomColor: AUTH_COLORS.otpBottomIdle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpCellSmall: {
    maxWidth: 48,
    height: 48,
  },
  otpCellActive: {
    backgroundColor: AUTH_COLORS.blushSoft,
    borderBottomColor: AUTH_COLORS.primary,
  },
  otpCellError: {
    borderBottomColor: AUTH_COLORS.error,
    backgroundColor: '#FFF5F5',
  },
  otpDigit: {
    ...fontStyle('title1', 700),
    color: AUTH_COLORS.ink,
  },
  otpDigitSmall: {
    ...fontMetrics('title1'),
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  errorText: {
    marginLeft: 6,
    ...fontStyle('caption', 600),
    color: AUTH_COLORS.error,
    flexShrink: 1,
  },
  timerRow: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    marginBottom: 16,
    minHeight: 28,
  },
  timerInline: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timerLabel: {
    marginLeft: 6,
    ...fontStyle('callout', 500),
    color: AUTH_COLORS.body,
  },
  timerCountdown: {
    fontWeight: '700',
    color: AUTH_COLORS.primary,
    fontFamily: FONT_HEAD,
  },
  resendTouchTarget: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  resendBtnText: {
    ...fontStyle('callout', 700),
    color: AUTH_COLORS.primary,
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
    ...fontMetrics('caption'),
    color: AUTH_COLORS.body,
  },
  keyboardDoneBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: AUTH_COLORS.blushSoft,
  },
  accessoryDoneText: {
    ...fontStyle('caption', 700),
    color: AUTH_COLORS.primary,
  },
});
