/**
 * ComingSoonCoverageView
 * Premium, welcoming Out-of-Delivery-Coverage experience matching Macra's
 * Neon Pink & Snow design language and reference composition.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import AppText from '../common/AppText';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import AppIcon from '../common/AppIcon';
import AppInput from '../common/AppInput';
import PrimaryButton from '../common/PrimaryButton';
import ComingSoonIllustration from './ComingSoonIllustration';
import locationRepository from '../../repositories/locationRepository';
import useCustomerStore from '../../store/useCustomerStore';
import { fontMetrics, fontStyle } from '../../theme/typography';

const MACRA_WORDMARK = require('../../../assets/macra-wordmark.png');

const THEME = {
  pink: '#FF2B85',
  pinkDark: '#D81A6A',
  snow: '#FFFBFC',
  petal: '#FFCAE4',
  petalSoft: '#FFF0F7',
  plum: '#392631',
  muted: '#75636D',
  white: '#FFFFFF',
  border: '#F7D3E4',
};

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function ConfirmationPinVisual({ checkScale }) {
  return (
    <View style={styles.confirmVisualWrap}>
      <Svg width={132} height={132} viewBox="0 0 132 132">
        <Defs>
          <LinearGradient id="confirmPinGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FF5CA3" />
            <Stop offset="1" stopColor="#D81668" />
          </LinearGradient>
        </Defs>
        <Circle cx="66" cy="66" r="58" fill="#FFF0F7" stroke="#FFCAE4" strokeWidth="2" />
        <Circle cx="66" cy="66" r="44" fill="#FFE3F0" />
        <Path
          d="M66 28 C51 28 39 40 39 55 C39 74 66 96 66 96 C66 96 93 74 93 55 C93 40 81 28 66 28 Z"
          fill="url(#confirmPinGrad)"
        />
        <Circle cx="66" cy="54" r="10" fill="#FFFFFF" />
      </Svg>
      <Animated.View
        style={[
          styles.confirmCheckBadge,
          { transform: [{ scale: checkScale }] },
        ]}
      >
        <AppIcon name="check" size={16} color={THEME.white} />
      </Animated.View>
    </View>
  );
}

export default function ComingSoonCoverageView({
  location,
  onChangeLocation,
  onBack,
  showBack = true,
  unavailable = false,
  onRetry,
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { customer, isAuthenticated } = useCustomerStore();

  const isDesktop = width >= 840;
  const isCompactMobile = !isDesktop && (width <= 360 || height <= 700);

  // Responsive typography & sizing fitted cleanly to all screen sizes
  const headingFontSize = isCompactMobile ? 22 : 32;
  const headingLineHeight = Math.round(headingFontSize * 1.16);
  const bodyFontSize = isCompactMobile ? 12 : 14;
  const illustrationWidth = isDesktop
    ? clamp(Math.round(width * 0.38), 320, 440)
    : clamp(Math.round(width * 0.86), 250, 355);
  const illustrationHeight = isDesktop
    ? Math.round(illustrationWidth * 0.72)
    : isCompactMobile
      ? Math.round(illustrationWidth * 0.62)
      : Math.round(illustrationWidth * 0.68);

  const areaName = String(location?.area || location?.label || '').trim();
  const cityName = String(location?.city || '').trim();
  const stateName = String(location?.state || '').trim();
  const initialPincode = String(location?.pincode || '').trim();
  const formattedAddress = String(
    location?.formattedAddress || location?.addressLine || [areaName, cityName].filter(Boolean).join(', ')
  ).trim();
  const lat = location?.latitude != null ? Number(location.latitude) : null;
  const lng = location?.longitude != null ? Number(location.longitude) : null;

  const [reduceMotion, setReduceMotion] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [updatesModalVisible, setUpdatesModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [contactPhone, setContactPhone] = useState(() =>
    String(customer?.phone || '').replace(/\D/g, '').slice(-10)
  );
  const [manualPincode, setManualPincode] = useState(initialPincode);
  const [alreadyRequested, setAlreadyRequested] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState(null);

  // Screen & button animations
  const logoFade = useRef(new Animated.Value(0)).current;
  const headingSlide = useRef(new Animated.Value(16)).current;
  const headingFade = useRef(new Animated.Value(0)).current;
  const ctaScale = useRef(new Animated.Value(1)).current;
  const confirmCheckScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setManualPincode(initialPincode);
    setConfirmationResult(null);
    setAlreadyRequested(false);
    setSubmitError('');
  }, [areaName, cityName, initialPincode, lat, lng]);

  useEffect(() => {
    if (customer?.phone) {
      setContactPhone(String(customer.phone).replace(/\D/g, '').slice(-10));
    }
  }, [customer?.phone]);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((enabled) => {
        if (mounted) setReduceMotion(Boolean(enabled));
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const useNative = Platform.OS !== 'web';
    if (reduceMotion) {
      logoFade.setValue(1);
      headingFade.setValue(1);
      headingSlide.setValue(0);
      return;
    }
    Animated.parallel([
      Animated.timing(logoFade, {
        toValue: 1,
        duration: 420,
        useNativeDriver: useNative,
      }),
      Animated.timing(headingFade, {
        toValue: 1,
        duration: 460,
        delay: 60,
        useNativeDriver: useNative,
      }),
      Animated.timing(headingSlide, {
        toValue: 0,
        duration: 460,
        delay: 60,
        useNativeDriver: useNative,
      }),
    ]).start();
  }, [reduceMotion, logoFade, headingFade, headingSlide]);

  // Check if current area has already been requested
  useEffect(() => {
    let active = true;
    if (!initialPincode && (lat == null || lng == null)) return () => { active = false; };
    locationRepository
      .checkExpansionStatus({
        pincode: initialPincode,
        addressLine: formattedAddress,
        latitude: lat,
        longitude: lng,
      })
      .then((res) => {
        if (!active) return;
        if (res?.alreadyRequested) {
          setAlreadyRequested(true);
        }
        if (res?.pincode && !initialPincode) {
          setManualPincode(res.pincode);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialPincode, formattedAddress, lat, lng]);

  useEffect(() => {
    if (!confirmationResult) return;
    const useNative = Platform.OS !== 'web';
    if (reduceMotion) {
      confirmCheckScale.setValue(1);
      return;
    }
    confirmCheckScale.setValue(0);
    Animated.spring(confirmCheckScale, {
      toValue: 1,
      friction: 5,
      tension: 65,
      useNativeDriver: useNative,
    }).start();
  }, [confirmationResult, reduceMotion, confirmCheckScale]);

  const handleGoLocation = useCallback(() => {
    if (onChangeLocation) {
      onChangeLocation();
      return;
    }
    router.push('/location');
  }, [onChangeLocation, router]);

  const handleGoBack = useCallback(() => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack?.()) {
      router.back();
    } else {
      router.push('/location');
    }
  }, [onBack, router]);

  const handleOpenRequestSheet = () => {
    if (alreadyRequested && !confirmationResult) {
      setConfirmationResult({
        alreadyRequested: true,
        locality: areaName || cityName || 'your neighbourhood',
        city: cityName,
        pincode: manualPincode || initialPincode,
      });
      return;
    }
    setSubmitError('');
    setSheetVisible(true);
  };

  const handleSubmitExpansionRequest = async () => {
    if (submitting) return;
    const cleanPhone = String(contactPhone || '').replace(/\D/g, '').slice(-10);
    if (!isAuthenticated && cleanPhone && cleanPhone.length !== 10) {
      setSubmitError('Please enter a valid 10-digit mobile number.');
      return;
    }
    const cleanPin = String(manualPincode || '').replace(/\D/g, '').slice(0, 6);
    if (cleanPin && cleanPin.length !== 6) {
      setSubmitError('Postal code must be 6 digits when entered.');
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await locationRepository.submitStoreRequest({
        name: customer?.name || '',
        phone: cleanPhone || null,
        email: customer?.email || null,
        area: areaName || cityName || 'Selected neighbourhood',
        city: cityName,
        state: stateName,
        pincode: cleanPin || null,
        latitude: Number.isFinite(lat) ? lat : null,
        longitude: Number.isFinite(lng) ? lng : null,
        addressLine: formattedAddress || null,
        notifyOnLaunch: true,
      });
      if (!res?.success) {
        setSubmitError(res?.message || 'Unable to submit your request right now. Please try again.');
        return;
      }
      setSheetVisible(false);
      setAlreadyRequested(true);
      setConfirmationResult({
        alreadyRequested: Boolean(res.alreadyRequested || res.request?.alreadyRequested),
        locality: res.request?.locality || areaName || cityName || 'your neighbourhood',
        city: res.request?.city || cityName,
        pincode: res.request?.pincode || cleanPin,
        status: res.request?.status || 'NEW',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePressIn = () => {
    if (reduceMotion) return;
    Animated.spring(ctaScale, {
      toValue: 0.97,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };

  const handlePressOut = () => {
    if (reduceMotion) return;
    Animated.spring(ctaScale, {
      toValue: 1,
      friction: 4,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };

  const locationSummary = useMemo(
    () => [areaName, cityName].filter(Boolean).join(', ') || formattedAddress || 'Selected area',
    [areaName, cityName, formattedAddress]
  );

  // Request Confirmation View (Section 11)
  if (confirmationResult) {
    const isDuplicate = Boolean(confirmationResult.alreadyRequested);
    const areaDisplay =
      [confirmationResult.locality, confirmationResult.city].filter(Boolean).join(', ') ||
      locationSummary;

    return (
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.header}>
          <Pressable
            onPress={() => setConfirmationResult(null)}
            style={styles.backBtn}
            hitSlop={10}
            accessibilityLabel="Back to Coming Soon"
          >
            <AppIcon name="arrow-left" size={18} color={THEME.plum} />
          </Pressable>
          <Image
            source={MACRA_WORDMARK}
            style={{ width: 120, height: 32 }}
            resizeMode="contain"
            accessibilityLabel="MACRA"
          />
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.confirmScrollContent,
            { paddingBottom: Math.max(insets.bottom + 24, 32) },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.confirmCard}>
            <ConfirmationPinVisual checkScale={confirmCheckScale} />

            <View style={styles.confirmStatusPill}>
              <View style={styles.confirmStatusDot} />
              <AppText style={styles.confirmStatusText}>
                {isDuplicate ? 'ALREADY REGISTERED' : 'REQUEST RECEIVED'}
              </AppText>
            </View>

            <AppText style={styles.confirmHeading}>
              {isDuplicate ? 'You’ve already requested Macra in this area!' : 'You’re on our map!'}
            </AppText>

            <AppText style={styles.confirmDesc}>
              {isDuplicate
                ? 'We already have your request logged for this neighbourhood and we’ll notify you as soon as a Macra Pod launches nearby.'
                : 'Thank you for helping us bring Macra closer to you. We’ve received your request for a Macra Pod in your neighbourhood.'}
            </AppText>

            <View style={styles.confirmAreaBox}>
              <View style={styles.confirmAreaRow}>
                <AppIcon name="map-pin" size={16} color={THEME.pink} />
                <AppText style={styles.confirmAreaTitle}>{areaDisplay}</AppText>
              </View>
              {confirmationResult.pincode ? (
                <AppText style={styles.confirmAreaMeta}>
                  Area code: {confirmationResult.pincode} · Notify on launch active
                </AppText>
              ) : null}
            </View>

            <PrimaryButton
              title="Change Delivery Location"
              onPress={handleGoLocation}
              size="large"
              style={styles.confirmChangeBtn}
            />

            <Pressable
              onPress={() => setConfirmationResult(null)}
              style={styles.confirmBackLink}
              hitSlop={8}
            >
              <AppText style={styles.confirmBackLinkText}>Back to Coming Soon</AppText>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    );
  }

  const headerSection = (
    <View style={styles.header}>
      {showBack ? (
        <Pressable
          onPress={handleGoBack}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
          hitSlop={10}
          accessibilityLabel="Go back"
        >
          <AppIcon name="arrow-left" size={18} color={THEME.plum} />
        </Pressable>
      ) : (
        <View style={styles.headerSpacer} />
      )}

      <Animated.View style={{ opacity: logoFade }}>
        <Image
          source={MACRA_WORDMARK}
          style={{ width: 132, height: 34 }}
          resizeMode="contain"
          accessibilityLabel="MACRA"
        />
      </Animated.View>

      <Pressable
        onPress={handleGoLocation}
        style={({ pressed }) => [styles.changeChip, pressed && { opacity: 0.75 }]}
        hitSlop={8}
        accessibilityLabel="Change delivery location"
      >
        <AppIcon name="map-pin" size={12} color={THEME.pink} />
        <AppText fixedScale style={styles.changeChipText} numberOfLines={1}>
          Change
        </AppText>
      </Pressable>
    </View>
  );

  const headingAndCopy = (
    <Animated.View
      style={[
        styles.headingBlock,
        isDesktop && styles.headingBlockDesktop,
        { opacity: headingFade, transform: [{ translateY: headingSlide }] },
      ]}
    >
      <View style={styles.titleRowWrap}>
        <AppText
          style={[
            styles.headlineDark,
            isDesktop && styles.headlineDesktop,
            { fontSize: headingFontSize, lineHeight: headingLineHeight }, // typography-allow
          ]}
        >
          {unavailable ? "We're unable to" : 'Macra is'}
        </AppText>
        {!unavailable && (
          /* Subtle 3-dash burst mark matching the reference design */
          <Svg width={28} height={28} viewBox="0 0 28 28" style={styles.burstSvg}>
            <Path d="M5 12 L10 3" stroke={THEME.pink} strokeWidth="2.8" strokeLinecap="round" />
            <Path d="M10 17 L21 10" stroke={THEME.pink} strokeWidth="2.8" strokeLinecap="round" />
            <Path d="M12 22 L23 21" stroke={THEME.pink} strokeWidth="2.8" strokeLinecap="round" />
          </Svg>
        )}
      </View>

      <AppText
        style={[
          styles.headlinePink,
          isDesktop && styles.headlineDesktop,
          { fontSize: headingFontSize, lineHeight: headingLineHeight }, // typography-allow
        ]}
      >
        {unavailable ? 'check delivery' : 'Coming Soon'}
      </AppText>

      <AppText
        style={[
          styles.headlineDark,
          isDesktop && styles.headlineDesktop,
          { fontSize: headingFontSize, lineHeight: headingLineHeight }, // typography-allow
        ]}
      >
        {unavailable ? 'availability right now.' : 'to Your Area!'}
      </AppText>

      {/* Subtle pastel curve accent beneath heading */}
      <View style={[styles.curveUnderlineWrap, isDesktop && { alignSelf: 'flex-start' }]}>
        <Svg width={150} height={12} viewBox="0 0 150 12">
          <Path
            d="M 8 8 Q 75 1 142 8"
            stroke={THEME.petal}
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      </View>

      <AppText
        style={[
          styles.descriptionText,
          isDesktop && styles.descriptionDesktop,
          { fontSize: bodyFontSize, lineHeight: Math.round(bodyFontSize * 1.48) }, // typography-allow
        ]}
      >
        {unavailable ? (
          'A temporary network or routing issue prevented us from checking your delivery route. Please retry in a moment or request a Macra Pod.'
        ) : (
          <>
            We’re expanding to more neighbourhoods. Request a{' '}
            <AppText style={styles.macraPodInline}> Macra Pod </AppText>{' '}
            in your location and help us bring fresh, healthy meals closer to you!
          </>
        )}
      </AppText>

      {locationSummary ? (
        <Pressable
          onPress={handleGoLocation}
          style={[styles.selectedAreaPill, isDesktop && { alignSelf: 'flex-start' }]}
        >
          <AppIcon name="map-pin" size={13} color={THEME.pink} />
          <AppText style={styles.selectedAreaText} numberOfLines={1}>
            {locationSummary}
          </AppText>
          <AppText style={styles.selectedAreaEdit}>Edit</AppText>
        </Pressable>
      ) : null}
    </Animated.View>
  );

  const ctaAndFooter = (
    <View style={[styles.actionsBlock, isDesktop && styles.actionsBlockDesktop]}>
      {unavailable && onRetry ? (
        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel="Retry checking delivery availability"
          style={({ pressed }) => [
            styles.ctaButton,
            { marginBottom: 10 },
            pressed && styles.ctaButtonPressed,
          ]}
        >
          <View style={styles.ctaIconBadge}>
            <AppIcon name="refresh-cw" size={18} color={THEME.white} />
          </View>
          <AppText style={styles.ctaLabel}>Retry</AppText>
          <AppIcon name="arrow-right" size={19} color={THEME.white} />
        </Pressable>
      ) : null}

      {/* Prominent full-width pink CTA button */}
      <Animated.View style={{ transform: [{ scale: ctaScale }], width: '100%' }}>
        <Pressable
          onPress={handleOpenRequestSheet}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={submitting}
          accessibilityRole="button"
          accessibilityLabel="Request a Macra Pod"
          style={({ pressed }) => [
            styles.ctaButton,
            alreadyRequested && styles.ctaButtonRequested,
            (pressed || submitting) && styles.ctaButtonPressed,
          ]}
        >
          <View style={styles.ctaIconBadge}>
            <AppIcon
              name={alreadyRequested ? 'check' : 'map-pin'}
              size={18}
              color={THEME.white}
            />
          </View>
          <AppText style={styles.ctaLabel}>
            {alreadyRequested ? 'Pod Requested · View Status' : 'Request a Macra Pod'}
          </AppText>
          {submitting ? (
            <ActivityIndicator size="small" color={THEME.white} />
          ) : (
            <AppIcon name="arrow-right" size={19} color={THEME.white} />
          )}
        </Pressable>
      </Animated.View>

      {/* Pastel notification commitment bar */}
      <View style={styles.notifyPill}>
        <View style={styles.notifyBellWrap}>
          <AppIcon name="bell" size={16} color={THEME.pink} />
        </View>
        <AppText style={styles.notifyText}>
          We’ll notify you as soon as Macra starts delivering in your area.
        </AppText>
      </View>

      {/* Minimal secondary footer */}
      <View style={styles.footerLinksRow}>
        <Pressable
          onPress={() => router.push('/support')}
          style={({ pressed }) => [styles.footerLinkBtn, pressed && { opacity: 0.65 }]}
          hitSlop={8}
        >
          <View style={styles.footerIconCircle}>
            <AppIcon name="help-circle" size={13} color={THEME.plum} />
          </View>
          <AppText style={styles.footerLinkText}>Need help?</AppText>
        </Pressable>

        <View style={styles.footerDivider} />

        <Pressable
          onPress={() => {
            if (isAuthenticated) {
              router.push('/notification-preferences');
            } else {
              setUpdatesModalVisible(true);
            }
          }}
          style={({ pressed }) => [styles.footerLinkBtn, pressed && { opacity: 0.65 }]}
          hitSlop={8}
        >
          <View style={styles.footerIconSquare}>
            <AppIcon name="bell" size={12} color={THEME.plum} />
          </View>
          <AppText style={styles.footerLinkText}>Get updates</AppText>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Decorative soft bottom wave */}
      <View style={styles.bottomWaveWrap} pointerEvents="none">
        <Svg width="100%" height={72} viewBox="0 0 400 72" preserveAspectRatio="none">
          <Path
            d="M0 34 Q100 10 200 32 T400 26 L400 72 L0 72 Z"
            fill="#FFEBF4"
            opacity="0.85"
          />
          <Path
            d="M0 48 Q120 26 240 46 T400 40 L400 72 L0 72 Z"
            fill="#FFDCEE"
            opacity="0.7"
          />
        </Svg>
      </View>

      {headerSection}

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isDesktop && styles.scrollContentDesktop,
          { paddingBottom: Math.max(insets.bottom + 24, 30) },
        ]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {isDesktop ? (
          <View style={styles.desktopGrid}>
            <View style={styles.desktopLeftCol}>
              {headingAndCopy}
              {ctaAndFooter}
            </View>
            <View style={styles.desktopRightCol}>
              <ComingSoonIllustration
                width={illustrationWidth}
                height={illustrationHeight}
              />
            </View>
          </View>
        ) : (
          <View style={styles.mobileColumn}>
            {headingAndCopy}
            <View style={styles.mobileIllustrationWrap}>
              <ComingSoonIllustration
                width={illustrationWidth}
                height={illustrationHeight}
              />
            </View>
            {ctaAndFooter}
          </View>
        )}
      </ScrollView>

      {/* Request a Macra Pod Confirmation Bottom Sheet (Section 10) */}
      <Modal
        visible={sheetVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => !submitting && setSheetVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <Pressable
            style={styles.modalDismissArea}
            onPress={() => !submitting && setSheetVisible(false)}
          />
          <View style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeaderRow}>
              <View style={styles.sheetIconCircle}>
                <AppIcon name="map-pin" size={18} color={THEME.pink} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={styles.sheetTitle}>Request a Macra Pod</AppText>
                <AppText style={styles.sheetSubtitle}>
                  Confirm your selected area so our expansion team can prioritize it
                </AppText>
              </View>
              <Pressable
                onPress={() => !submitting && setSheetVisible(false)}
                style={styles.sheetCloseBtn}
                hitSlop={8}
              >
                <AppIcon name="x" size={18} color={THEME.muted} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={{ maxHeight: height * 0.56 }}
            >
              {/* Location Summary Preview */}
              <View style={styles.previewCard}>
                <View style={styles.previewRow}>
                  <AppText style={styles.previewLabel}>NEIGHBOURHOOD</AppText>
                  <AppText style={styles.previewValue}>
                    {areaName || cityName || 'Selected neighbourhood'}
                  </AppText>
                </View>

                {cityName ? (
                  <View style={styles.previewRow}>
                    <AppText style={styles.previewLabel}>CITY</AppText>
                    <AppText style={styles.previewValue}>
                      {[cityName, stateName].filter(Boolean).join(', ')}
                    </AppText>
                  </View>
                ) : null}

                {initialPincode ? (
                  <View style={styles.previewRow}>
                    <AppText style={styles.previewLabel}>POSTAL CODE</AppText>
                    <AppText style={styles.previewValue}>{initialPincode}</AppText>
                  </View>
                ) : null}

                {formattedAddress ? (
                  <View style={styles.previewRow}>
                    <AppText style={styles.previewLabel}>SELECTED LOCATION</AppText>
                    <AppText style={styles.previewAddress}>{formattedAddress}</AppText>
                  </View>
                ) : null}

                {Number.isFinite(lat) && Number.isFinite(lng) ? (
                  <View style={styles.coordsPill}>
                    <AppIcon name="navigation" size={12} color={THEME.pink} />
                    <AppText style={styles.coordsText}>
                      Pin coordinates: {lat.toFixed(4)}, {lng.toFixed(4)}
                    </AppText>
                  </View>
                ) : null}
              </View>

              {!initialPincode ? (
                <AppInput
                  label="Postal Code (Optional)"
                  value={manualPincode}
                  onChangeText={(txt) => {
                    setManualPincode(txt.replace(/\D/g, '').slice(0, 6));
                    setSubmitError('');
                  }}
                  placeholder="6-digit pincode if known"
                  keyboardType="number-pad"
                  maxLength={6}
                  containerStyle={{ marginTop: 12 }}
                />
              ) : null}

              {!isAuthenticated || !customer?.phone ? (
                <AppInput
                  label="Mobile Number for Launch Alert (Optional)"
                  value={contactPhone}
                  onChangeText={(txt) => {
                    setContactPhone(txt.replace(/\D/g, '').slice(0, 10));
                    setSubmitError('');
                  }}
                  placeholder="10-digit mobile number"
                  keyboardType="phone-pad"
                  maxLength={10}
                  containerStyle={{ marginTop: 10 }}
                />
              ) : null}

              {submitError ? (
                <View style={styles.errorBanner}>
                  <AppIcon name="alert" size={15} color="#DC2626" />
                  <AppText style={styles.errorText}>{submitError}</AppText>
                </View>
              ) : null}
            </ScrollView>

            <View style={styles.sheetFooter}>
              <PrimaryButton
                title={submitting ? 'Submitting Request...' : 'Submit Request'}
                onPress={handleSubmitExpansionRequest}
                loading={submitting}
                disabled={submitting}
                size="large"
              />
              <Pressable
                onPress={() => {
                  setSheetVisible(false);
                  handleGoLocation();
                }}
                style={styles.sheetChangeLocBtn}
                disabled={submitting}
              >
                <AppText style={styles.sheetChangeLocText}>Change location</AppText>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Get Updates modal when guest taps "Get updates" */}
      <Modal
        visible={updatesModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setUpdatesModalVisible(false)}
      >
        <Pressable style={styles.updatesBackdrop} onPress={() => setUpdatesModalVisible(false)}>
          <Pressable style={styles.updatesCard} onPress={() => {}}>
            <View style={styles.updatesBellCircle}>
              <AppIcon name="bell" size={22} color={THEME.pink} />
            </View>
            <AppText style={styles.updatesTitle}>Launch Notifications</AppText>
            <AppText style={styles.updatesBody}>
              Sign in with your mobile number so we can send you an instant push & SMS notification as soon as Macra opens in {areaName || 'your area'}.
            </AppText>
            <PrimaryButton
              title="Sign In for Launch Alerts"
              onPress={() => {
                setUpdatesModalVisible(false);
                router.push('/login');
              }}
              size="large"
              style={{ width: '100%' }}
            />
            <Pressable
              onPress={() => setUpdatesModalVisible(false)}
              style={{ marginTop: 12, paddingVertical: 6 }}
            >
              <AppText style={styles.confirmBackLinkText}>Maybe later</AppText>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: THEME.snow,
    position: 'relative',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 8,
    zIndex: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FCEBF3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 68,
  },
  changeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: THEME.petalSoft,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  changeChipText: {
    ...fontStyle('caption', 700),
    color: THEME.plum,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 6,
    justifyContent: 'space-between',
    zIndex: 2,
  },
  scrollContentDesktop: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  desktopGrid: {
    width: '100%',
    maxWidth: 1040,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 40,
  },
  desktopLeftCol: {
    flex: 1,
    maxWidth: 480,
    alignItems: 'flex-start',
  },
  desktopRightCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  headingBlock: {
    alignItems: 'center',
    width: '100%',
    marginTop: 4,
  },
  headingBlockDesktop: {
    alignItems: 'flex-start',
  },
  titleRowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  burstSvg: {
    marginLeft: 6,
    marginTop: -6,
  },
  headlineDark: {
    fontWeight: '700',
    color: THEME.plum,
    textAlign: 'center',
    letterSpacing: -0.6,
  },
  headlinePink: {
    fontWeight: '700',
    color: THEME.pink,
    textAlign: 'center',
    letterSpacing: -0.6,
  },
  headlineDesktop: {
    textAlign: 'left',
  },
  curveUnderlineWrap: {
    marginTop: 2,
    marginBottom: 8,
    alignSelf: 'center',
  },
  descriptionText: {
    color: THEME.muted,
    textAlign: 'center',
    maxWidth: 340,
    fontWeight: '500',
  },
  descriptionDesktop: {
    textAlign: 'left',
    maxWidth: 440,
  },
  macraPodInline: {
    backgroundColor: '#FFE0EF',
    color: THEME.pink,
    fontWeight: '700',
    borderRadius: 6,
    overflow: 'hidden',
  },
  selectedAreaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#FFF5F9',
    borderWidth: 1,
    borderColor: THEME.border,
    maxWidth: '92%',
  },
  selectedAreaText: {
    ...fontStyle('caption', 700),
    color: THEME.plum,
    flexShrink: 1,
  },
  selectedAreaEdit: {
    ...fontStyle('caption', 700),
    color: THEME.pink,
    marginLeft: 2,
  },
  mobileIllustrationWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
    width: '100%',
  },
  actionsBlock: {
    width: '100%',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  actionsBlockDesktop: {
    alignItems: 'flex-start',
    marginTop: 22,
    maxWidth: 420,
  },
  ctaButton: {
    width: '100%',
    minHeight: 54,
    borderRadius: 999,
    backgroundColor: THEME.pink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    shadowColor: THEME.pink,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 6,
  },
  ctaButtonRequested: {
    backgroundColor: '#E11D74',
  },
  ctaButtonPressed: {
    opacity: 0.9,
  },
  ctaIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaLabel: {
    flex: 1,
    textAlign: 'center',
    color: THEME.white,
    ...fontStyle('button', 700),
  },
  notifyPill: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.petalSoft,
    borderWidth: 1,
    borderColor: '#FFD6EA',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  notifyBellWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: THEME.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifyText: {
    flex: 1,
    ...fontStyle('caption', 600),
    color: THEME.plum,
  },
  footerLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 6,
    gap: 18,
  },
  footerLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  footerIconCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: THEME.plum,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerIconSquare: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.plum,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerLinkText: {
    ...fontStyle('callout', 600),
    color: THEME.plum,
  },
  footerDivider: {
    width: 1,
    height: 16,
    backgroundColor: '#EBD7E1',
  },
  bottomWaveWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  // Modal Sheet
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(57, 38, 49, 0.42)',
    justifyContent: 'flex-end',
  },
  modalDismissArea: {
    flex: 1,
  },
  sheetCard: {
    backgroundColor: THEME.white,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5D5DF',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  sheetIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: THEME.petalSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitle: {
    ...fontStyle('bodyLarge', 700),
    color: THEME.plum,
  },
  sheetSubtitle: {
    ...fontMetrics('caption'),
    color: THEME.muted,
    marginTop: 2,
  },
  sheetCloseBtn: {
    padding: 4,
  },
  previewCard: {
    backgroundColor: '#FFF7FA',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  previewRow: {
    gap: 2,
  },
  previewLabel: {
    ...fontStyle('micro', 700),
    color: THEME.muted,
  },
  previewValue: {
    ...fontStyle('callout', 700),
    color: THEME.plum,
  },
  previewAddress: {
    ...fontMetrics('caption'),
    color: THEME.plum,
  },
  coordsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.white,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: THEME.border,
    marginTop: 2,
  },
  coordsText: {
    ...fontStyle('caption', 600),
    color: THEME.muted,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 10,
    marginTop: 12,
  },
  errorText: {
    flex: 1,
    ...fontStyle('caption', 600),
    color: '#DC2626',
  },
  sheetFooter: {
    marginTop: 16,
    gap: 8,
  },
  sheetChangeLocBtn: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  sheetChangeLocText: {
    ...fontStyle('callout', 700),
    color: THEME.pink,
  },
  // Confirmation screen
  confirmScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    backgroundColor: THEME.white,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: THEME.border,
    shadowColor: THEME.pink,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  confirmVisualWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  confirmCheckBadge: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#16A34A',
    borderWidth: 3,
    borderColor: THEME.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.petalSoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 12,
  },
  confirmStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: THEME.pink,
  },
  confirmStatusText: {
    ...fontStyle('caption', 700),
    color: THEME.pink,
  },
  confirmHeading: {
    ...fontStyle('title1', 700),
    color: THEME.plum,
    textAlign: 'center',
    marginBottom: 8,
  },
  confirmDesc: {
    ...fontMetrics('callout'),
    color: THEME.muted,
    textAlign: 'center',
    marginBottom: 16,
  },
  confirmAreaBox: {
    width: '100%',
    backgroundColor: '#FFF7FA',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 12,
    marginBottom: 18,
    alignItems: 'center',
  },
  confirmAreaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  confirmAreaTitle: {
    ...fontStyle('callout', 700),
    color: THEME.plum,
  },
  confirmAreaMeta: {
    ...fontMetrics('caption'),
    color: THEME.muted,
    marginTop: 4,
  },
  confirmChangeBtn: {
    width: '100%',
  },
  confirmBackLink: {
    marginTop: 12,
    paddingVertical: 6,
  },
  confirmBackLinkText: {
    ...fontStyle('callout', 700),
    color: THEME.muted,
  },
  // Updates modal
  updatesBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(57, 38, 49, 0.42)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  updatesCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: THEME.white,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
  },
  updatesBellCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: THEME.petalSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  updatesTitle: {
    ...fontStyle('bodyLarge', 700),
    color: THEME.plum,
    marginBottom: 6,
  },
  updatesBody: {
    ...fontMetrics('callout'),
    color: THEME.muted,
    textAlign: 'center',
    marginBottom: 18,
  },
});
