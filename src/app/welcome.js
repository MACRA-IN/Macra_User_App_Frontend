/**
 * Macra Food — Welcome Screen (Figma Style Guide Aligned)
 * Source: Macra Food / Style guide & Reference Image 02
 *
 * Visual Foundations:
 * - Canvas: #F7F5EF
 * - Forest: #163E32
 * - Terracotta: #E07945
 * - Actions: 354 × 52 - r14
 */

import React from 'react';
import {
  View,
  StyleSheet,
  Image,
  Pressable,
  Platform,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, spacing, typography, shadows } from '../theme';
import { AppText } from '../components';
import useCustomerStore from '../store/useCustomerStore';

const WELCOME_HERO_IMAGE = require('../../assets/food-otp-lifestyle.jpg');

export default function WelcomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isMobileViewport = width <= 480;

  const handleSkip = () => {
    useCustomerStore.getState().setGuestSession();
    router.replace('/home');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="dark" translucent={false} backgroundColor={colors.canvas} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isMobileViewport ? styles.frameMobile : styles.frameDesktop,
        ]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Top Header Row */}
        <View style={styles.topBar}>
          <AppText
            variant="title1"
            weight="heavy"
            color={colors.forest}
            style={styles.brandTitle}
          >
            macra
          </AppText>

          <Pressable
            onPress={handleSkip}
            hitSlop={12}
            style={styles.skipBtn}
            accessibilityLabel="Skip to menu"
          >
            <AppText variant="bodySmall" weight="medium" color={colors.muted}>
              Skip
            </AppText>
          </Pressable>
        </View>

        {/* Hero Photo Card: 4 rounded corners on warm canvas */}
        <View style={styles.heroCardContainer}>
          <Image
            source={WELCOME_HERO_IMAGE}
            style={styles.heroImage}
            resizeMode="cover"
          />
        </View>

        {/* Information & Tagline */}
        <View style={styles.infoSection}>
          <AppText
            variant="caption"
            weight="heavy"
            color={colors.terracotta}
            style={styles.kicker}
          >
            MADE FRESH. MADE NEARBY.
          </AppText>

          <AppText
            variant="hero"
            weight="heavy"
            color={colors.forest}
            style={styles.heading}
          >
            Healthy food.{'\n'}Close to home.
          </AppText>

          <AppText
            variant="body"
            color={colors.muted}
            style={styles.subtitle}
          >
            Fresh, nourishing bowls and balanced meals, delivered from your neighbourhood Macra store.
          </AppText>

          {/* Carousel indicators: pill + dots */}
          <View style={styles.carouselIndicators}>
            <View style={styles.indicatorPill} />
            <View style={styles.indicatorDot} />
            <View style={styles.indicatorDot} />
          </View>
        </View>

        {/* Action Buttons: 354 × 52 - r14 */}
        <View style={styles.buttonSection}>
          <Pressable
            onPress={() => router.push('/register')}
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] },
            ]}
            accessibilityLabel="Create account"
          >
            <AppText
              variant="body"
              weight="semibold"
              color="#FFFFFF"
              style={styles.primaryBtnText}
            >
              Create account
            </AppText>
          </Pressable>

          <Pressable
            onPress={() => router.push('/login')}
            style={({ pressed }) => [
              styles.secondaryBtn,
              pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] },
            ]}
            accessibilityLabel="Log in"
          >
            <AppText
              variant="body"
              weight="semibold"
              color={colors.forest}
              style={styles.secondaryBtnText}
            >
              Log in
            </AppText>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: colors.canvas,
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
  },
  frameDesktop: {
    maxWidth: 430,
    width: '100%',
    alignSelf: 'center',
    minHeight: '100%',
    backgroundColor: colors.canvas,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
  },
  frameMobile: {
    width: '100%',
    backgroundColor: colors.canvas,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  brandTitle: {
    fontSize: 28,
    letterSpacing: -0.6,
    fontFamily: typography.headingFontFamily,
  },
  skipBtn: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  heroCardContainer: {
    marginHorizontal: 24,
    marginTop: 8,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: colors.softGreen,
    height: 250,
    ...shadows.subtle,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  infoSection: {
    paddingHorizontal: 24,
    paddingTop: spacing.lg,
  },
  kicker: {
    fontSize: 11,
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  heading: {
    fontSize: 34,
    lineHeight: 41.5,
    letterSpacing: -0.8,
    fontFamily: typography.headingFontFamily,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.muted,
  },
  carouselIndicators: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  indicatorPill: {
    width: 20,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.forest,
    marginRight: 6,
  },
  indicatorDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginRight: 6,
  },
  buttonSection: {
    paddingHorizontal: 24,
    marginTop: 'auto',
    gap: 12,
  },
  primaryBtn: {
    height: 52,
    backgroundColor: colors.forest,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    ...shadows.subtle,
  },
  primaryBtnText: {
    fontSize: 14,
    letterSpacing: 0,
  },
  secondaryBtn: {
    height: 52,
    backgroundColor: colors.card,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  secondaryBtnText: {
    fontSize: 14,
    letterSpacing: 0,
  },
});
