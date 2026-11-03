/**
 * Macra Food — Customer Login Screen (Creative Clean Nutrition Edition)
 * Features:
 * - Chef-prepared gourmet protein bowl lifestyle photography (high-protein, fresh & clean)
 * - Distinct, creative Macra slogan ("CLEAN EATING. FROM OUR dedicated kitchen IN 24 MINS")
 * - Top navigation bar with Macra logo, cloud kitchen subtitle, and frosted Skip button
 * - Sleek pure-white bottom sheet pinned firmly to the FOOTER side (no middle gap)
 * - Phone input (+91), Continue CTA, Create Account link, and legal disclaimer
 */

import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Image,
  Pressable,
  TextInput,
  Platform,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import colors from '../theme/colors';
import spacing from '../theme/spacing';
import radius from '../theme/radius';
import shadows from '../theme/shadows';
import { AppText, AppIcon } from '../components';
import authRepository from '../repositories/authRepository';
import useCustomerStore from '../store/useCustomerStore';

// Creative gourmet protein bowl photography for Macra clean nutrition
const AUTH_HERO_IMAGE = require('../../assets/food-auth-gourmet.jpg');

export default function LoginScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isMobileViewport = width <= 480;

  const [phone, setPhone] = useState('9876543210');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

  const isValidPhone = phone.trim().replace(/\D/g, '').length === 10;

  return (
    <View style={styles.root}>
      <StatusBar style="light" translucent backgroundColor="transparent" />

      <View
        style={[
          styles.contentFrame,
          isMobileViewport
            ? styles.contentFrameMobile
            : styles.contentFrameDesktop,
        ]}
      >
        {/* Upper Section: Full-Bleed Creative Gourmet Nutrition Hero */}
        <View style={styles.heroSection}>
          <Image
            source={AUTH_HERO_IMAGE}
            style={styles.heroImage}
            resizeMode="cover"
          />
          {/* Subtle gradient vignette for contrast and slogan legibility */}
          <View style={styles.heroOverlayGradient} />

          {/* Top Bar: Back Action / Brand + Frosted Skip Pill */}
          <View style={styles.topBar}>
            {router.canGoBack() ? (
              <Pressable
                onPress={() => router.back()}
                style={styles.backButton}
                hitSlop={12}
                accessibilityLabel="Go back"
              >
                <AppIcon name="arrow-left" size={18} color="#FFFFFF" />
                <AppText variant="bodySmall" weight="bold" color="#FFFFFF" style={styles.backText}>
                  Back
                </AppText>
              </Pressable>
            ) : (
              <View style={styles.brandRow}>
                <View style={styles.brandLogoWrap}>
                  <AppText variant="title1" weight="heavy" color="#FFFFFF" style={styles.brandName}>
                    macra
                  </AppText>
                  <View style={styles.brandSparkleWrap}>
                    <AppIcon name="sparkles" size={13} color="#FFE500" />
                  </View>
                </View>
                <View style={styles.brandSubWrap}>
                  <AppText variant="tiny" weight="heavy" color="#FFE500" style={styles.brandSubLine}>
                    dedicated clean
                  </AppText>
                  <AppText variant="tiny" weight="heavy" color="#FFE500" style={styles.brandSubLine}>
                    cloud kitchens
                  </AppText>
                </View>
              </View>
            )}

            {router.canGoBack() && (
              <View style={styles.brandRow}>
                <View style={styles.brandLogoWrap}>
                  <AppText variant="title1" weight="heavy" color="#FFFFFF" style={styles.brandName}>
                    macra
                  </AppText>
                  <View style={styles.brandSparkleWrap}>
                    <AppIcon name="sparkles" size={13} color="#FFE500" />
                  </View>
                </View>
              </View>
            )}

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

          {/* Center Creative Clean Nutrition Slogan */}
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
        </View>

        {/* Bottom Sheet Card: Anchored Firmly to the Footer Side */}
        <View style={styles.bottomSheetCard}>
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
              placeholder="98765 43210"
              placeholderTextColor="#9CA3AF"
              keyboardType="phone-pad"
              maxLength={10}
              autoFocus={Platform.OS === 'web'}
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
          <Pressable
            onPress={handleSendOtp}
            disabled={loading || !isValidPhone}
            style={({ pressed }) => [
              styles.continueBtn,
              isValidPhone ? styles.continueBtnActive : styles.continueBtnDisabled,
              pressed && isValidPhone && { opacity: 0.9, transform: [{ scale: 0.98 }] },
            ]}
          >
            <AppText
              variant="body"
              weight="bold"
              color="#FFFFFF"
              style={styles.continueBtnText}
            >
              {loading ? 'Sending code...' : 'Continue'}
            </AppText>
          </Pressable>

          {/* Create Account Action Link */}
          <View style={styles.registerRow}>
            <AppText variant="caption" color="#6B7280">
              New to Macra Food?{' '}
            </AppText>
            <Pressable onPress={() => router.push('/register')} hitSlop={8}>
              <AppText variant="caption" weight="bold" color={colors.forestGreen}>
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
                Privacy policy
              </AppText>
              {' & '}
              <AppText
                variant="tiny"
                weight="bold"
                color="#4B5563"
                style={styles.legalLink}
                onPress={() => router.push('/terms')}
              >
                Terms of Conditions
              </AppText>
              {' apply'}
            </AppText>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    height: '100%',
    backgroundColor: '#0B132B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentFrame: {
    width: '100%',
    height: '100%',
    backgroundColor: '#0B132B',
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'space-between',
  },
  contentFrameDesktop: {
    maxWidth: 420,
    maxHeight: 844,
    borderRadius: 28,
    marginVertical: 'auto',
    ...shadows.elevated,
  },
  contentFrameMobile: {
    maxWidth: '100%',
    height: '100%',
    borderRadius: 0,
    marginVertical: 0,
  },
  heroSection: {
    flex: 1,
    minHeight: 380,
    width: '100%',
    position: 'relative',
    justifyContent: 'space-between',
    backgroundColor: '#0B132B',
  },
  heroImage: {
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 52 : 36,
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
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    borderRadius: radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 5,
  },
  sloganContainer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg + 10,
    zIndex: 5,
  },
  sloganMain: {
    fontSize: 34,
    lineHeight: 36,
    letterSpacing: -0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  sloganScript: {
    fontSize: 38,
    lineHeight: 42,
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
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  continueBtnActive: {
    backgroundColor: '#0B132B',
    ...shadows.card,
  },
  continueBtnDisabled: {
    backgroundColor: '#CBD5E1',
  },
  continueBtnText: {
    fontSize: 16,
    letterSpacing: 0.2,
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
});
