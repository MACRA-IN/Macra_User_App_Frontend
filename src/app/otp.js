/**
 * Macra Food — OTP Verification Screen
 * Features:
 * - Subtle, elegant light theme matching Macra Figma reference (#F8F6F2)
 * - Lifestyle food hero imagery anchored in upper view
 * - Animated bottom footer sheet pinned firmly to bottom with smooth slide-up and fade transition
 * - Responsive 402px container layout for mobile & desktop media queries
 * - 4-digit code verification with individual cell inputs and auto-advance
 * - Live resend countdown timer, number edit link, development auto-fill helper
 * - ZERO emojis (100% Lucide vector icons)
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  Platform,
  Image,
  Animated,
  KeyboardAvoidingView,
  Keyboard,
  InputAccessoryView,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import colors from '../theme/colors';
import spacing from '../theme/spacing';
import radius from '../theme/radius';
import shadows from '../theme/shadows';
import typography from '../theme/typography';
import { animeEasings } from '../theme/motion';
import { AppText, AppIcon } from '../components';
import authRepository from '../repositories/authRepository';
import useCustomerStore from '../store/useCustomerStore';
import useLocationStore from '../store/useLocationStore';
import realTimeLocationService from '../services/location/realTimeLocationService';
import kitchenRepository from '../repositories/kitchenRepository';
import networkService from '../services/network/networkService';
import { syncAccountData } from '../services/session/accountSync';

// The user service issues 4-digit codes (macra-userserver/src/modules/auth/otp.js).
const OTP_LENGTH = 4;
const RESEND_TIMEOUT_SECONDS = 30;
const OTP_HERO_IMAGE = require('../../assets/food-otp-lifestyle.jpg');
const OTP_ACCESSORY_ID = 'macra-otp-accessory';

export default function OtpScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const phone = typeof params.phone === 'string' ? params.phone : '';

  // Opened without a phone number (deep link, web refresh): start sign-in again.
  useEffect(() => {
    if (!phone) router.replace('/login');
  }, [phone, router]);

  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const { width, height } = useWindowDimensions();
  const isMobileViewport = width <= 480;

  const [otpCode, setOtpCode] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [secondsRemaining, setSecondsRemaining] = useState(RESEND_TIMEOUT_SECONDS);
  const [canResend, setCanResend] = useState(false);

  const slideAnim = useRef(new Animated.Value(40)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const otpInputRef = useRef(null);
  const verifyingRef = useRef(false);
  const lastAutoSubmittedRef = useRef('');

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = () => {
      setKeyboardVisible(true);
      setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 80);
    };
    const onHide = () => setKeyboardVisible(false);
    const subShow = Keyboard.addListener(showEvent, onShow);
    const subHide = Keyboard.addListener(hideEvent, onHide);
    return () => {
      subShow?.remove?.();
      subHide?.remove?.();
    };
  }, []);
  const setCustomer = useCustomerStore((state) => state.setCustomer);
  const setSelectedLocation = useCustomerStore((state) => state.setSelectedLocation);
  const setAssignedKitchen = useCustomerStore((state) => state.setAssignedKitchen);

  // Smooth entrance animation for footer sheet powered by Anime.js outExpo
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        easing: animeEasings.outExpo,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 350,
        easing: animeEasings.outExpo,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  }, []);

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

  const handleVerify = async (codeOverride) => {
    if (verifyingRef.current || loading) return;
    setError('');
    const enteredCode = typeof codeOverride === 'string' ? codeOverride : otpCode;

    if (enteredCode.length < OTP_LENGTH) {
      setError(`Please enter the full ${OTP_LENGTH}-digit verification code.`);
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
          name: params.name || res.customer.name || '',
          firstName: params.firstName || (params.name ? params.name.split(' ')[0] : res.customer.firstName || ''),
          lastName: params.lastName || res.customer.lastName || '',
          email: params.email || res.customer.email || '',
          gender: params.gender || null,
        };
        // Store the session first (persisted securely): saving sign-up details below needs the token.
        setCustomer(enrichedCustomer, res.token, res.refreshToken || null);

        if (params.name || params.email) {
          try {
            await authRepository.register({ name: params.name, email: params.email });
          } catch (saveError) {
            // Signed in either way; the name can be edited from the profile later.
            console.warn('[OTP] Could not save sign-up details:', saveError?.message);
          }
        }

        // New number verified from the sign-in screen: collect the profile next, without a second OTP.
        if (res.isNewUser && !params.name) {
          router.replace({ pathname: '/register', params: { verified: '1', redirect: params.redirect || '' } });
          return;
        }

        // Returning customer: their saved addresses and default address come from the backend.
        const { defaultAddress: defaultAddr } = await syncAccountData({ applyDefaultAddress: false });

        if (params.redirect) {
          router.replace(params.redirect);
          return;
        }

        if (defaultAddr && defaultAddr.latitude != null) {
          useLocationStore.getState().setDeliveryFromSaved(defaultAddr);
          useCustomerStore.getState().setSelectedAddress(defaultAddr);
          router.replace('/home');
          return;
        }

        // Step 2: New user, or no saved address: use live device location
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

        // Proceed straight to Home
        router.replace('/home');
      } else {
        setError(res.error || 'Invalid code entered. Check the SMS and try again.');
      }
    } catch (err) {
      setError(err.message || 'Verification failed. Please retry.');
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
    } catch (err) {
      setError('Failed to resend code. Please wait a moment.');
      setCanResend(true);
    }
  };

  const handleBack = () => {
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

  return (
    <View style={styles.root}>
      <StatusBar style="dark" translucent={false} backgroundColor="#F7F5EF" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardContainer}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.rootScroll}
          contentContainerStyle={[
            styles.rootScrollContent,
            isMobileViewport ? styles.scrollContentMobile : styles.scrollContentDesktop,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View
            style={[
              styles.screenFrame,
              isMobileViewport ? styles.frameMobile : styles.frameDesktop,
            ]}
          >
            {/* Top Bar with Back Button and Brand */}
            <View
              style={[
                styles.topBar,
                isMobileViewport && { paddingTop: Math.max(insets.top + 6, Platform.OS === 'ios' ? 46 : 16) },
              ]}
            >
              <Pressable
                onPress={handleBack}
                style={({ pressed }) => [
                  styles.backButton,
                  pressed && { opacity: 0.7 },
                ]}
                hitSlop={12}
                accessibilityLabel="Go back"
              >
              <AppIcon name="arrow-left" size={20} color={colors.primary} />
              <AppText
                variant="bodySmall"
                weight="bold"
                color={colors.primary}
                style={styles.backText}
              >
                Back
              </AppText>
            </Pressable>

            <View style={styles.brandCenter}>
              <AppText
                variant="title1"
                weight="heavy"
                color={colors.primary}
                style={styles.brandTitle}
              >
                macra
              </AppText>
            </View>

            {/* Spacer for symmetrical balancing */}
            <View style={{ width: 60 }} />
          </View>

          {/* Upper Lifestyle Image Area (collapses on compact viewports when keyboard opens) */}
          {!(keyboardVisible && isMobileViewport && height < 820) && (
            <View style={[styles.upperImageContainer, keyboardVisible && isMobileViewport && styles.upperImageCompact]}>
              <View style={[styles.imageCard, keyboardVisible && isMobileViewport && styles.imageCardCompact]}>
                <Image
                  source={OTP_HERO_IMAGE}
                  style={styles.image}
                  resizeMode="cover"
                />
              </View>
            </View>
          )}

          {/* Animated Verification Bottom Sheet pinned to Footer Side */}
          <Animated.View
            style={[
              styles.footerSheet,
              isMobileViewport && {
                paddingBottom: keyboardVisible ? 18 : Math.max(insets.bottom + 16, 28),
              },
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {/* Sheet Handle */}
            <View style={styles.sheetHandle} />

            <View style={styles.sheetContent}>
              <AppText
                variant="h2"
                weight="heavy"
                color={colors.primary}
                style={styles.mainTitle}
              >
                Verify with OTP
              </AppText>

                  <View style={styles.phoneRow}>
                    <AppText variant="bodySmall" color="#59675E" style={{ flexShrink: 1 }}>
                      Code sent via SMS to{' '}
                      <AppText variant="bodySmall" weight="bold" color="#183029">
                        +91 {phone}
                      </AppText>
                    </AppText>
                    <Pressable onPress={() => router.back()} hitSlop={8} style={styles.editBtn}>
                      <AppText variant="bodySmall" weight="bold" color="#E07945">
                        Edit
                      </AppText>
                    </Pressable>
                  </View>

                  {/* Single logical TextInput controlling visual OTP boxes (preserves SMS autofill + leading zeroes) */}
                  <Pressable
                    onPress={() => otpInputRef.current?.focus?.()}
                    style={styles.otpCompositeWrap}
                    accessibilityLabel="Enter verification code"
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
                      editable={!loading}
                      caretHidden
                      autoFocus={Platform.OS === 'web'}
                      inputAccessoryViewID={Platform.OS === 'ios' ? OTP_ACCESSORY_ID : undefined}
                      style={styles.hiddenLogicalOtpInput}
                    />
                    <View style={styles.boxesContainer} pointerEvents="none">
                      {Array.from({ length: OTP_LENGTH }).map((_, index) => {
                        const digit = otpCode[index] || '';
                        const activeIdx = Math.min(otpCode.length, OTP_LENGTH - 1);
                        const isFocused = inputFocused && (index === otpCode.length || (otpCode.length === OTP_LENGTH && index === activeIdx));
                        const hasValue = digit.length > 0;

                        return (
                          <View
                            key={index}
                            style={[
                              styles.otpBox,
                              isFocused && styles.otpBoxFocused,
                              hasValue && styles.otpBoxFilled,
                              Boolean(error) && styles.otpBoxError,
                            ]}
                          >
                            <AppText
                              variant="title1"
                              weight="heavy"
                              color={hasValue ? colors.primary : '#CBD5E1'}
                              style={styles.otpDigitLabel}
                            >
                              {hasValue ? digit : '•'}
                            </AppText>
                          </View>
                        );
                      })}
                    </View>
                  </Pressable>

                  {/* Error Feedback */}
                  {error ? (
                    <View style={styles.errorBanner}>
                      <AppIcon name="alert" size={14} color="#9C4524" />
                      <AppText variant="caption" color="#9C4524" style={{ marginLeft: 6 }}>
                        {error}
                      </AppText>
                    </View>
                  ) : null}

                  {/* Resend Link / Countdown */}
                  <View style={styles.resendSection}>
                    {canResend ? (
                      <Pressable onPress={handleResendOtp} hitSlop={8}>
                        <AppText variant="bodySmall" weight="bold" color="#E07945">
                          Resend Verification SMS
                        </AppText>
                      </Pressable>
                    ) : (
                      <AppText variant="bodySmall" color="#59675E">
                        Resend code in{' '}
                        <AppText variant="bodySmall" weight="bold" color={colors.primary}>
                          00:{secondsRemaining < 10 ? `0${secondsRemaining}` : secondsRemaining}
                        </AppText>
                      </AppText>
                    )}
                  </View>

                  {/* Primary Verify Button */}
                  <Pressable
                    onPress={() => handleVerify()}
                    disabled={loading || otpCode.length < OTP_LENGTH}
                    style={({ pressed }) => [
                      styles.verifyBtn,
                      otpCode.length === OTP_LENGTH
                        ? styles.verifyBtnActive
                        : styles.verifyBtnDisabled,
                      pressed &&
                        otpCode.length === OTP_LENGTH && {
                          opacity: 0.9,
                          transform: [{ scale: 0.98 }],
                        },
                    ]}
                  >
                    <AppText variant="body" weight="bold" color="#FFFFFF" style={styles.verifyBtnText}>
                      {loading ? 'Verifying code...' : 'Verify & Proceed'}
                    </AppText>
                  </Pressable>

            </View>
          </Animated.View>
        </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {Platform.OS === 'ios' && (
        <InputAccessoryView nativeID={OTP_ACCESSORY_ID}>
          <View style={styles.keyboardAccessoryBar}>
            <AppText variant="caption" color="#6B7280">
              Enter {OTP_LENGTH}-digit verification code
            </AppText>
            <Pressable
              onPress={() => Keyboard.dismiss()}
              hitSlop={10}
              style={styles.keyboardDoneBtn}
              accessibilityRole="button"
              accessibilityLabel="Done entering code"
            >
              <AppText variant="bodySmall" weight="bold" color={colors.primary}>
                Done
              </AppText>
            </Pressable>
          </View>
        </InputAccessoryView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F7F5EF',
  },
  keyboardContainer: {
    flex: 1,
  },
  rootScroll: {
    flex: 1,
    backgroundColor: '#F7F5EF',
  },
  rootScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContentMobile: {
    paddingVertical: 0,
    minHeight: '100%',
  },
  scrollContentDesktop: {
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  screenFrame: {
    flex: 1,
    width: '100%',
    justifyContent: 'space-between',
    backgroundColor: '#F7F5EF',
  },
  frameDesktop: {
    maxWidth: 420,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E3E6DD',
    overflow: 'hidden',
    ...shadows.elevated,
  },
  frameMobile: {
    width: '100%',
    minHeight: '100%',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 50 : 16,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingRight: 10,
  },
  backText: {
    marginLeft: 6,
    fontSize: 15,
  },
  brandCenter: {
    alignItems: 'center',
  },
  brandTitle: {
    fontSize: 26,
    letterSpacing: -0.6,
    fontFamily: typography.headingFontFamily,
  },
  upperImageContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
    justifyContent: 'center',
  },
  upperImageCompact: {
    flex: 0,
    paddingVertical: 6,
  },
  imageCard: {
    width: '100%',
    height: 180,
    minHeight: 140,
    maxHeight: 220,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#EDE8DE',
    ...shadows.subtle,
  },
  imageCardCompact: {
    height: 96,
    minHeight: 96,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  footerSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 12,
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    borderWidth: 1,
    borderColor: '#E3E6DD',
    ...shadows.elevated,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#DDE2D6',
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetContent: {
    width: '100%',
  },
  mainTitle: {
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.5,
    fontFamily: typography.headingFontFamily,
    marginBottom: 6,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  editBtn: {
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  otpCompositeWrap: {
    position: 'relative',
    width: '100%',
    marginBottom: 10,
  },
  hiddenLogicalOtpInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.02,
    fontSize: 22,
    zIndex: 2,
  },
  boxesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  otpDigitLabel: {
    fontSize: 22,
    lineHeight: 28,
    fontFamily: typography.headingFontFamily,
  },
  otpBox: {
    flex: 1,
    maxWidth: 52,
    height: 58,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E3E6DD',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.subtle,
  },
  otpBoxFocused: {
    borderColor: colors.primary,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
  },
  otpBoxFilled: {
    borderColor: colors.primary,
    backgroundColor: '#FFFFFF',
  },
  otpBoxError: {
    borderColor: '#9C4524',
  },
  otpInputText: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
    width: '100%',
    height: '100%',
    textAlign: 'center',
    fontFamily: typography.headingFontFamily,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none', outlineWidth: 0 } : {}),
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAEDE4',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginTop: 6,
  },
  resendSection: {
    alignItems: 'center',
    marginVertical: 14,
  },
  verifyBtn: {
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyBtnActive: {
    backgroundColor: colors.primary,
    ...shadows.subtle,
  },
  verifyBtnDisabled: {
    backgroundColor: '#C5CDC7',
  },
  verifyBtnText: {
    fontSize: 16,
    letterSpacing: 0.3,
  },
  quickFillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    paddingVertical: 4,
  },
  confirmCardWrapper: {
    width: '100%',
    paddingVertical: 4,
  },
  confirmHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  confirmIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FDE8F2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  locationDetailsCard: {
    backgroundColor: '#FAFAFB',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EFEFEF',
    marginBottom: 16,
  },
  localityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  accuracyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    alignSelf: 'flex-start',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginTop: 8,
  },
  devGpsTag: {
    marginTop: 6,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
  },
  confirmDeliveryBtn: {
    height: 50,
    backgroundColor: colors.primary,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.subtle,
  },
  changeLocationBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginTop: 6,
  },
  keyboardAccessoryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E7EB',
    paddingHorizontal: 16,
    height: 44,
  },
  keyboardDoneBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#FFF1F7',
  },
});
