/**
 * Macra Food — Customer Login Screen (Creative Clean Nutrition Edition)
 * Optimized for both Mobile Viewports and Desktop/Laptop/Tablet Viewports (e.g. Nest Hub Max 1280x800).
 * Features:
 * - Chef-prepared gourmet protein bowl lifestyle photography (high-protein, fresh & clean)
 * - Distinct, creative Macra slogan ("CLEAN EATING. FROM OUR dedicated kitchen IN 24 MINS")
 * - Top navigation bar with Macra logo, cloud kitchen subtitle, and frosted Skip button
 * - Sleek pure-white bottom sheet pinned firmly to the FOOTER side (no middle gap)
 * - Phone input (+91), Continue CTA, Create Account link, and legal disclaimer
 * - Zero clipping or offscreen buttons: fully scrollable container for desktop viewports
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Image,
  Pressable,
  TextInput,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
  Keyboard,
  InputAccessoryView,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import colors from '../theme/colors';
import spacing from '../theme/spacing';
import radius from '../theme/radius';
import shadows from '../theme/shadows';
import { AppText, AppIcon, PrimaryButton } from '../components';
import authRepository from '../repositories/authRepository';
import useCustomerStore from '../store/useCustomerStore';
import useLocationStore from '../store/useLocationStore';

// Creative gourmet protein bowl photography for Macra clean nutrition
const AUTH_HERO_IMAGE = require('../../assets/food-auth-gourmet.jpg');
const PHONE_ACCESSORY_ID = 'macra-login-phone-accessory';

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const { width } = useWindowDimensions();
  const isMobileViewport = width <= 480;

  const [phone, setPhone] = useState('');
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

  const handleSendOtp = async () => {
    setError('');
    const cleaned = phone.trim().replace(/\D/g, '');

    if (cleaned.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    try {
      setLoading(true);
      const res = await authRepository.requestOtp(cleaned);
      if (res.success) {
        router.push({
          pathname: '/otp',
          params: { phone: cleaned, isNewUser: 'false' },
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to send verification code. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    // Set active guest session (can browse menu, but prompts login for cart & profile)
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

  const isValidPhone = phone.trim().replace(/\D/g, '').length === 10;

  const isCompactHero = keyboardVisible && isMobileViewport;

  return (
    <KeyboardAvoidingView
      style={[
        styles.root,
        isMobileViewport && keyboardVisible && Platform.OS === 'ios' && { backgroundColor: '#FFFFFF' },
      ]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <StatusBar style="light" translucent backgroundColor="transparent" />

      <ScrollView
        ref={scrollRef}
        style={[
          styles.rootScroll,
          isMobileViewport && keyboardVisible && Platform.OS === 'ios' && { backgroundColor: '#FFFFFF' },
        ]}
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
            styles.contentFrame,
            isMobileViewport
              ? styles.contentFrameMobile
              : styles.contentFrameDesktop,
          ]}
        >
          {/* Full-Bleed Creative Gourmet Nutrition Photography Background */}
          <Image
            source={AUTH_HERO_IMAGE}
            style={styles.heroBackgroundImage}
            resizeMode="cover"
          />
          {/* Subtle gradient vignette for contrast and slogan legibility */}
          <View style={styles.heroOverlayGradient} />

          {/* Upper Section: Top Bar + Creative Clean Nutrition Slogan */}
          <View style={[styles.heroSection, isCompactHero && styles.heroSectionCompact]}>
            {/* Top Bar: Back Action / Brand + Frosted Skip Pill */}
            <View
              style={[
                styles.topBar,
                isMobileViewport && { paddingTop: Math.max(insets.top + 8, Platform.OS === 'ios' ? 48 : 20) },
              ]}
            >
              <Pressable
                onPress={handleBack}
                style={styles.backButton}
                hitSlop={12}
                accessibilityLabel="Go back"
              >
                <AppIcon name="arrow-left" size={18} color="#FFFFFF" />
                <AppText variant="bodySmall" weight="bold" color="#FFFFFF" style={styles.backText}>
                  Back
                </AppText>
              </Pressable>

              <View style={styles.brandRow}>
                <Image
                  source={require('../../assets/macra-app-icon.png')}
                  style={{ width: 26, height: 26, borderRadius: 6, marginRight: 8 }}
                  resizeMode="contain"
                />
                <View style={styles.brandLogoWrap}>
                  <AppText variant="title1" weight="heavy" color="#FFFFFF" style={styles.brandName}>
                    macra
                  </AppText>
                  <View style={styles.brandSparkleWrap}>
                    <AppIcon name="sparkles" size={13} color="#FFE500" />
                  </View>
                </View>
                {/* No room for the tagline next to Back and Skip on small phones */}
                {width >= 375 ? (
                  <View style={styles.brandSubWrap}>
                    <AppText variant="tiny" weight="heavy" color="#FFE500" style={styles.brandSubLine}>
                      dedicated clean
                    </AppText>
                    <AppText variant="tiny" weight="heavy" color="#FFE500" style={styles.brandSubLine}>
                      cloud kitchens
                    </AppText>
                  </View>
                ) : null}
              </View>

              <Pressable
                onPress={handleSkip}
                style={({ pressed }) => [
                  styles.skipPill,
                  pressed && { opacity: 0.7, transform: [{ scale: 0.95 }] },
                ]}
                hitSlop={12}
                accessibilityLabel="Skip to home menu"
              >
                <AppText variant="caption" weight="bold" color="#FFFFFF">
                  Skip
                </AppText>
              </Pressable>
            </View>

            {/* Center Creative Clean Nutrition Slogan (collapses cleanly while typing) */}
            {!isCompactHero && (
              <View style={styles.sloganContainer}>
                <AppText variant="hero" weight="heavy" color="#FFE500" style={styles.sloganMain}>
                  CLEAN EATING.{'\n'}FROM OUR
                </AppText>
                <AppText variant="title1" weight="medium" color="#FFE500" style={styles.sloganScript}>
                  dedicated kitchen
                </AppText>
                <View style={styles.etaPill}>
                  <AppText variant="caption" weight="heavy" color="#FFFFFF" style={styles.etaPillText}>
                    IN 24 MINS
                  </AppText>
                </View>
              </View>
            )}
          </View>

          {/* Bottom Sheet Card: Anchored Firmly to the Footer Side */}
          <View
            style={[
              styles.bottomSheetCard,
              isMobileViewport && {
                paddingBottom: keyboardVisible ? 18 : Math.max(insets.bottom + 16, 28),
              },
            ]}
          >
            <AppText variant="title1" weight="bold" color="#111827" style={styles.sheetTitle}>
              Log in with your number
            </AppText>

            {/* Phone Input Box (+91 - [number]) */}
            <View style={styles.inputContainer}>
              <AppText variant="body" weight="bold" color="#111827" style={styles.prefixText}>
                +91 -
              </AppText>
              <TextInput
                style={styles.textInput}
                value={phone}
                onChangeText={(text) => {
                  setPhone(text.replace(/\D/g, '').slice(0, 10));
                  if (error) setError('');
                }}
                placeholder="10-digit mobile number"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
                textContentType="telephoneNumber"
                autoComplete="tel"
                returnKeyType="done"
                onSubmitEditing={() => {
                  if (isValidPhone && !loading) handleSendOtp();
                }}
                maxLength={10}
                autoFocus={Platform.OS === 'web'}
                inputAccessoryViewID={Platform.OS === 'ios' ? PHONE_ACCESSORY_ID : undefined}
                underlineColorAndroid="transparent"
              />
              {phone.length > 0 && (
                <Pressable onPress={() => setPhone('')} hitSlop={8} style={styles.clearBtn}>
                  <AppIcon name="close" size={13} color="#6B7280" />
                </Pressable>
              )}
            </View>

            {error ? (
              <AppText variant="caption" color={colors.warmCoral} style={styles.helperText}>
                {error}
              </AppText>
            ) : (
              <AppText variant="caption" color="#6B7280" style={styles.helperText}>
                We'll send a verification code here
              </AppText>
            )}

            {/* Full-Width Pill Continue Button */}
            <PrimaryButton
              title={loading ? 'Sending code...' : 'Continue'}
              onPress={handleSendOtp}
              disabled={!isValidPhone}
              loading={loading}
              style={styles.continueBtn}
            />

            {/* Create Account Action Link */}
            <View style={styles.registerRow}>
              <AppText variant="caption" color="#6B7280">
                New to Macra Food?{' '}
              </AppText>
              <Pressable onPress={() => router.push('/register')} hitSlop={8}>
                <AppText variant="caption" weight="bold" color={colors.primary}>
                  Create an account
                </AppText>
              </Pressable>
            </View>

            {/* Legal Disclaimer */}
            <View style={styles.legalRow}>
              <AppText variant="tiny" color="#9CA3AF" align="center">
                By clicking "Continue"{' '}
                <AppText
                  variant="tiny"
                  weight="bold"
                  color="#4B5563"
                  style={styles.legalLink}
                  onPress={() => router.push('/privacy')}
                >
                  Terms & Conditions
                </AppText>{' '}
                apply.
              </AppText>
            </View>
          </View>
        </View>
      </ScrollView>

      {Platform.OS === 'ios' && (
        <InputAccessoryView nativeID={PHONE_ACCESSORY_ID}>
          <View style={styles.keyboardAccessoryBar}>
            <AppText variant="caption" color="#6B7280">
              {isValidPhone ? '10 digits entered' : '+91 · Enter 10-digit mobile number'}
            </AppText>
            <Pressable
              onPress={() => Keyboard.dismiss()}
              hitSlop={10}
              style={styles.keyboardDoneBtn}
              accessibilityRole="button"
              accessibilityLabel="Done entering phone number"
            >
              <AppText variant="bodySmall" weight="bold" color={colors.primary}>
                Done
              </AppText>
            </Pressable>
          </View>
        </InputAccessoryView>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0B132B',
  },
  rootScroll: {
    flex: 1,
    backgroundColor: '#0B132B',
  },
  rootScrollContent: {
    flexGrow: 1,
  },
  scrollContentMobile: {
    paddingVertical: 0,
    minHeight: '100%',
    flexGrow: 1,
  },
  scrollContentDesktop: {
    paddingVertical: 24,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    flexGrow: 1,
  },
  contentFrame: {
    width: '100%',
    backgroundColor: '#0B132B',
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'space-between',
    flexDirection: 'column',
  },
  contentFrameDesktop: {
    maxWidth: 420,
    width: '100%',
    minHeight: 740,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    ...shadows.elevated,
  },
  contentFrameMobile: {
    maxWidth: '100%',
    width: '100%',
    flex: 1,
    minHeight: '100%',
    borderRadius: 0,
  },
  heroBackgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  heroOverlayGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.32)',
  },
  heroSection: {
    flex: 1,
    minHeight: 300,
    width: '100%',
    position: 'relative',
    justifyContent: 'flex-start',
    zIndex: 1,
  },
  heroSectionCompact: {
    flex: 0,
    minHeight: 0,
    paddingBottom: 16,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 52 : 24,
    paddingHorizontal: spacing.md,
    zIndex: 10,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  backText: {
    marginLeft: 6,
    lineHeight: 18,
    includeFontPadding: false,
    letterSpacing: 0.3,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
    minWidth: 0,
    marginHorizontal: 8,
  },
  brandLogoWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandName: {
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  brandSparkleWrap: {
    marginLeft: 3,
    marginBottom: 4,
  },
  brandSubWrap: {
    justifyContent: 'center',
    marginLeft: 4,
  },
  brandSubLine: {
    fontSize: 10,
    lineHeight: 12,
    letterSpacing: 0.2,
    textShadowColor: 'rgba(0, 0, 0, 0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  skipPill: {
    flexShrink: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  sloganContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: 16,
    paddingBottom: 24,
  },
  sloganMain: {
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.5,
    marginBottom: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  sloganScript: {
    fontSize: 34,
    lineHeight: 38,
    fontStyle: 'italic',
    marginTop: -3,
    marginBottom: spacing.xs,
    fontFamily: Platform.select({
      web: "'Caveat', 'Playfair Display', 'Brush Script MT', 'Dancing Script', cursive",
      default: undefined,
    }),
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  etaPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#059669',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 4,
  },
  etaPillText: {
    fontSize: 13,
    letterSpacing: 0.5,
  },
  bottomSheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    width: '100%',
    paddingHorizontal: spacing.lg,
    paddingTop: 24,
    paddingBottom: Platform.OS === 'ios' ? 44 : 28,
    zIndex: 20,
    ...shadows.elevated,
  },
  sheetTitle: {
    marginBottom: spacing.md,
    fontSize: 21,
    lineHeight: 26,
  },
  inputContainer: {
    height: 54,
    backgroundColor: '#F5F6F8',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  prefixText: {
    fontSize: 16,
    marginRight: 6,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    padding: 0,
    margin: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  clearBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  helperText: {
    marginTop: 8,
    marginBottom: spacing.md + 2,
    fontSize: 13,
  },
  continueBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    marginBottom: spacing.md,
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  legalRow: {
    marginTop: 2,
    paddingHorizontal: spacing.xs,
  },
  legalLink: {
    textDecorationLine: 'underline',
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
