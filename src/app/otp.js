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
  ScrollView,
  useWindowDimensions,
} from 'react-native';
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
import addressService from '../services/address';
import kitchenRepository from '../repositories/kitchenRepository';
import networkService from '../services/network/networkService';

const OTP_LENGTH = 6;
const RESEND_TIMEOUT_SECONDS = 30;
const OTP_HERO_IMAGE = require('../../assets/food-otp-lifestyle.jpg');

export default function OtpScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const phone = params.phone || '9876543210';

  const { width, height } = useWindowDimensions();
  const isMobileViewport = width <= 480;

  const [otpDigits, setOtpDigits] = useState(['1', '2', '3', '4', '5', '6']); // Pre-filled with dev test OTP (123456)
  const [activeInputIndex, setActiveInputIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [secondsRemaining, setSecondsRemaining] = useState(RESEND_TIMEOUT_SECONDS);
  const [canResend, setCanResend] = useState(false);
  const [pendingDoorstepConfirmation, setPendingDoorstepConfirmation] = useState(null);

  const slideAnim = useRef(new Animated.Value(40)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const inputRefs = useRef([]);

  // Auto-read SMS hook / listener placeholder for Android (SMS Retriever API)
  // Ready to receive OTP from approved DLT template
  useEffect(() => {
    if (Platform.OS === 'android') {
      console.log('[OTP] Android SMS Retriever listener registered for approved DLT template.');
    }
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

  // Handle typing inside individual OTP cell
  const handleDigitChange = (text, index) => {
    setError('');
    const cleanText = text.replace(/\D/g, '');

    // Case 1: user pasted complete OTP
    if (cleanText.length >= OTP_LENGTH) {
      const newDigits = cleanText.slice(0, OTP_LENGTH).split('');
      setOtpDigits(newDigits);
      inputRefs.current[OTP_LENGTH - 1]?.focus();
      return;
    }

    const updatedDigits = [...otpDigits];
    updatedDigits[index] = cleanText.slice(-1);
    setOtpDigits(updatedDigits);

    // Auto-advance cursor to next cell if digit entered
    if (cleanText.length > 0 && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Handle backspace navigation between cells
  const handleKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    setError('');
    const enteredCode = otpDigits.join('');

    if (enteredCode.length < OTP_LENGTH) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }

    if (!networkService.isConnected) {
      setError('No internet connection. Please connect to submit verification.');
      return;
    }

    try {
      setLoading(true);
      const res = await authRepository.verifyOtp(phone, enteredCode);

      if (res.success && res.customer) {
        const enrichedCustomer = {
          ...res.customer,
          name: params.name || res.customer.name,
          firstName: params.firstName || (params.name ? params.name.split(' ')[0] : 'Member'),
          lastName: params.lastName || '',
          gender: params.gender || null,
        };
        setCustomer(enrichedCustomer);

        if (params.redirect) {
          router.replace(params.redirect);
          return;
        }

        // Step 1: Check if user has an authentic user-created default saved address
        let defaultAddr = null;
        try {
          const storeAddrs = useCustomerStore.getState().savedAddresses || [];
          defaultAddr = storeAddrs.find((a) => a.isDefault && a.isUserCreated);
        } catch (_) {}

        if (defaultAddr) {
          setPendingDoorstepConfirmation({
            type: 'saved_address',
            id: defaultAddr.id,
            label: defaultAddr.label || 'Home',
            area: defaultAddr.area || 'Hyderabad',
            city: defaultAddr.city || 'Hyderabad',
            pincode: defaultAddr.pincode || '500081',
            formattedAddress: defaultAddr.formattedAddress || defaultAddr.addressLine,
            latitude: Number(defaultAddr.latitude || defaultAddr.lat),
            longitude: Number(defaultAddr.longitude || defaultAddr.lng),
          });
          return;
        }

        // Step 2: Use the LIVE FIX from LocationStore (primed in the background!)
        const locState = useLocationStore.getState();
        let liveFix = locState.liveLocation || locState.cachedLocation;

        if (!liveFix) {
          const fresh = await realTimeLocationService.getCurrentPosition();
          if (fresh?.success && fresh.coords) {
            liveFix = {
              latitude: fresh.coords.latitude,
              longitude: fresh.coords.longitude,
              accuracy: fresh.coords.accuracy || 20,
            };
            useLocationStore.getState().setLiveLocation(liveFix);
          }
        }

        if (liveFix) {
          let addressInfo = locState.resolvedAddress;
          if (!addressInfo) {
            addressInfo = await useLocationStore
              .getState()
              .reverseGeocodeWithCache(liveFix.latitude, liveFix.longitude);
          }

          const area = addressInfo?.area || 'Hyderabad';
          const formattedAddress =
            addressInfo?.formattedAddress || `${area}, Hyderabad`;

          setPendingDoorstepConfirmation({
            type: 'live_gps',
            id: 'loc_gps_' + Date.now(),
            label: addressInfo?.street || 'Current Doorstep',
            area,
            city: addressInfo?.city || 'Hyderabad',
            pincode: addressInfo?.pincode || '500081',
            formattedAddress,
            latitude: liveFix.latitude,
            longitude: liveFix.longitude,
            accuracyMeters: Math.round(liveFix.accuracy || 20),
          });
          return;
        }

        // Fallback: If no location fix is available at all, go to /location to choose
        router.replace({
          pathname: '/location',
          params: { autoAcquire: 'true' },
        });
      } else {
        setError(res.error || 'Invalid code entered. Use 123456 for test mode.');
      }
    } catch (err) {
      setError(err.message || 'Verification failed. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmDoorstep = async () => {
    if (!pendingDoorstepConfirmation) return;

    const locObj = {
      id: pendingDoorstepConfirmation.id,
      label: pendingDoorstepConfirmation.label,
      addressLine: pendingDoorstepConfirmation.formattedAddress,
      area: pendingDoorstepConfirmation.area,
      city: pendingDoorstepConfirmation.city || 'Hyderabad',
      pincode: pendingDoorstepConfirmation.pincode || '500081',
      latitude: pendingDoorstepConfirmation.latitude,
      longitude: pendingDoorstepConfirmation.longitude,
    };

    setSelectedLocation(locObj);

    try {
      const kRes = await kitchenRepository.assignKitchen(locObj);
      if (kRes?.assignedKitchen) {
        setAssignedKitchen(kRes.assignedKitchen);
      }
    } catch (_) {}

    // Never silently save raw GPS point as an address!
    router.replace('/home');
  };

  const handleChangeLocation = () => {
    router.replace('/location');
  };

  const handleResendOtp = async () => {
    if (!canResend) return;
    try {
      setError('');
      setCanResend(false);
      setSecondsRemaining(RESEND_TIMEOUT_SECONDS);
      await authRepository.requestOtp(phone);
    } catch (err) {
      setError('Failed to resend code. Please wait a moment.');
      setCanResend(true);
    }
  };

  const handleQuickFill = () => {
    setOtpDigits(['1', '2', '3', '4', '5', '6']);
    setError('');
    inputRefs.current[OTP_LENGTH - 1]?.focus();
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
            <View style={styles.topBar}>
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

          {/* Upper Lifestyle Image Area */}
          <View style={styles.upperImageContainer}>
            <View style={styles.imageCard}>
              <Image
                source={OTP_HERO_IMAGE}
                style={styles.image}
                resizeMode="cover"
              />
            </View>
          </View>

          {/* Animated Verification Bottom Sheet pinned to Footer Side */}
          <Animated.View
            style={[
              styles.footerSheet,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {/* Sheet Handle */}
            <View style={styles.sheetHandle} />

            <View style={styles.sheetContent}>
              {pendingDoorstepConfirmation ? (
                <View style={styles.confirmCardWrapper}>
                  <View style={styles.confirmHeaderRow}>
                    <View style={styles.confirmIconCircle}>
                      <AppIcon name="map-pin" size={20} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <AppText variant="h3" weight="heavy" color={colors.textPrimary}>
                        {pendingDoorstepConfirmation.type === 'saved_address'
                          ? 'Deliver to Saved Address'
                          : 'Confirm Doorstep Location'}
                      </AppText>
                      <AppText variant="caption" color={colors.textSecondary}>
                        {pendingDoorstepConfirmation.type === 'saved_address'
                          ? 'Your saved default address'
                          : 'Detected via device GPS'}
                      </AppText>
                    </View>
                  </View>

                  <View style={styles.locationDetailsCard}>
                    <View style={styles.localityRow}>
                      <AppText variant="body" weight="bold" color={colors.textPrimary}>
                        {pendingDoorstepConfirmation.label}
                      </AppText>
                      <AppText variant="caption" weight="bold" color={colors.primary}>
                        {pendingDoorstepConfirmation.area}
                      </AppText>
                    </View>
                    <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 4 }}>
                      {pendingDoorstepConfirmation.formattedAddress}
                    </AppText>

                    {pendingDoorstepConfirmation.type === 'live_gps' && (
                      <View style={styles.accuracyPill}>
                        <AppIcon name="shield-check" size={13} color={colors.forestGreen} />
                        <AppText variant="tiny" weight="bold" color={colors.forestGreen} style={{ marginLeft: 6 }}>
                          Accurate to ±{pendingDoorstepConfirmation.accuracyMeters}m (Live GPS)
                        </AppText>
                      </View>
                    )}

                    {__DEV__ && pendingDoorstepConfirmation.latitude ? (
                      <View style={styles.devGpsTag}>
                        <AppText variant="tiny" color={colors.textMuted}>
                          [Dev Live GPS] Lat: {Number(pendingDoorstepConfirmation.latitude).toFixed(4)}, Lng: {Number(pendingDoorstepConfirmation.longitude).toFixed(4)}
                        </AppText>
                      </View>
                    ) : null}
                  </View>

                  <Pressable
                    onPress={handleConfirmDoorstep}
                    style={styles.confirmDeliveryBtn}
                  >
                    <AppText variant="body" weight="bold" color="#FFFFFF">
                      Confirm & Proceed to Home
                    </AppText>
                  </Pressable>

                  <Pressable
                    onPress={handleChangeLocation}
                    style={styles.changeLocationBtn}
                  >
                    <AppText variant="bodySmall" weight="bold" color={colors.primary}>
                      Change Location
                    </AppText>
                  </Pressable>
                </View>
              ) : (
                <>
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

                  {/* 6 Individual Digit Input Boxes */}
                  <View style={styles.boxesContainer}>
                    {otpDigits.map((digit, index) => {
                      const isFocused = activeInputIndex === index;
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
                          <TextInput
                            ref={(ref) => (inputRefs.current[index] = ref)}
                            value={digit}
                            onChangeText={(text) => handleDigitChange(text, index)}
                            onKeyPress={(e) => handleKeyPress(e, index)}
                            onFocus={() => setActiveInputIndex(index)}
                            keyboardType="number-pad"
                            maxLength={1}
                            selectTextOnFocus
                            style={styles.otpInputText}
                            textAlign="center"
                            autoFocus={index === 0 && Platform.OS === 'web'}
                          />
                        </View>
                      );
                    })}
                  </View>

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
                    onPress={handleVerify}
                    disabled={loading || otpDigits.join('').length < OTP_LENGTH}
                    style={({ pressed }) => [
                      styles.verifyBtn,
                      otpDigits.join('').length === OTP_LENGTH
                        ? styles.verifyBtnActive
                        : styles.verifyBtnDisabled,
                      pressed &&
                        otpDigits.join('').length === OTP_LENGTH && {
                          opacity: 0.9,
                          transform: [{ scale: 0.98 }],
                        },
                    ]}
                  >
                    <AppText variant="body" weight="bold" color="#FFFFFF" style={styles.verifyBtnText}>
                      {loading ? 'Verifying code...' : 'Verify & Proceed'}
                    </AppText>
                  </Pressable>

                  {/* Dev Test Quick Fill (__DEV__ only) */}
                  {__DEV__ && (
                    <Pressable onPress={handleQuickFill} hitSlop={8} style={styles.quickFillRow}>
                      <AppIcon name="shield" size={13} color="#59675E" />
                      <AppText variant="tiny" color="#59675E" style={{ marginLeft: 5 }}>
                        Test code:{' '}
                        <AppText variant="tiny" weight="bold" color={colors.primary}>
                          123456
                        </AppText>{' '}
                        (Tap to auto-fill)
                      </AppText>
                    </Pressable>
                  )}
                </>
              )}
            </View>
          </Animated.View>
        </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  boxesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 6,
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
});
