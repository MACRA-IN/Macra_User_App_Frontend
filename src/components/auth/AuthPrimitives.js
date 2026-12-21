/**
 * Reusable Auth UI Primitives for Macra Food
 * Implements the top-anchored mobile-first auth layout using Macra's official
 * Neon Pink (#FF2B85), Snow (#FFFBFC), and Pastel Petal (#FFCAE4) palette.
 */

import React from 'react';
import {
  View,
  Image,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import AppText from '../common/AppText';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import colors from '../../theme/colors';
import typography from '../../theme/typography';

const MACRA_WORDMARK = require('../../../assets/macra-wordmark.png');

export const AUTH_COLORS = {
  primary: colors.primary,            // #FF2B85 (Macra Neon Pink)
  deepPink: colors.emeraldDark,       // #D81A6A
  pageBg: '#FFF5F9',                  // Soft Snow Blush tint on #FFFBFC base
  cardBg: colors.card,                // #FFFFFF
  blush: colors.pastelPetal,          // #FFCAE4
  blushSoft: colors.softGreenAlt,     // #FFE8F2
  blushInput: colors.snow,            // #FFFBFC
  blushCircleOuter: '#FFE3F0',
  blushCircleInner: colors.pastelPetal,
  border: colors.border,              // #F2D6E3
  otpBottomIdle: '#F4A8CA',
  ink: '#181516',
  label: '#392631',
  body: '#5A5558',
  muted: '#6E686B',
  promoBody: '#5C2A44',
  success: colors.success,            // #16A34A
  error: colors.error,                // #DC2626
  errorBg: colors.errorLight,         // #FEE2E2
};

// Inline crisp 2.4px stroke SVGs with round caps (zero emojis)
export function ChevronLeftIcon({ size = 18, color = AUTH_COLORS.primary }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 18l-6-6 6-6"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ChevronDownIcon({ size = 14, color = AUTH_COLORS.primary }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 9l6 6 6-6"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ArrowRightIcon({ size = 18, color = '#FFFFFF' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12h14M13 6l6 6-6 6"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function CloseXIcon({ size = 12, color = '#FFFFFF' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 6L6 18M6 6l12 12"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function CheckCircleIcon({ size = 15, color = AUTH_COLORS.success }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9.5" stroke={color} strokeWidth={2.2} />
      <Path
        d="M8.5 12.2l2.3 2.3 4.8-5"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ShieldIcon({ size = 13, color = AUTH_COLORS.deepPink }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2.5L4.5 5.8v5.7c0 4.7 3.2 9 7.5 10.2 4.3-1.2 7.5-5.5 7.5-10.2V5.8L12 2.5z"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ClockIcon({ size = 14, color = AUTH_COLORS.muted }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9.5" stroke={color} strokeWidth={2.2} />
      <Path
        d="M12 7v5l3.2 2"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function LockIcon({ size = 13, color = AUTH_COLORS.muted }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x="4.5"
        y="11"
        width="15"
        height="9.5"
        rx="2.5"
        stroke={color}
        strokeWidth={2.2}
      />
      <Path
        d="M8 11V7.5a4 4 0 0 1 8 0V11"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function AlertIcon({ size = 14, color = AUTH_COLORS.error }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9.5" stroke={color} strokeWidth={2.2} />
      <Path
        d="M12 8v4.5M12 16h.01"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function BowlIllustration() {
  return (
    <Svg width={44} height={44} viewBox="0 0 48 48" fill="none">
      {/* Macro nutrition toppings */}
      <Circle cx="17" cy="21" r="6" fill="#22C55E" />
      <Circle cx="26" cy="19" r="6.5" fill="#F97316" />
      <Circle cx="32" cy="22" r="5" fill="#84CC16" />
      <Circle cx="21" cy="23" r="4.5" fill="#FACC15" />
      {/* Pink Macra Bowl */}
      <Path
        d="M8 24h32c0 8.8-7.2 15-16 15S8 32.8 8 24z"
        fill={AUTH_COLORS.primary}
      />
      <Rect x="16" y="38.5" width="16" height="3.2" rx="1.6" fill={AUTH_COLORS.deepPink} />
      <Rect x="7" y="23" width="34" height="3" rx="1.5" fill="#FF59A2" />
    </Svg>
  );
}

export function BagCheckIllustration() {
  return (
    <Svg width={34} height={34} viewBox="0 0 36 36" fill="none">
      <Path
        d="M13 11.5V9.5a5 5 0 0 1 10 0v2"
        stroke={AUTH_COLORS.primary}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
      <Path
        d="M7.5 11.5h21l1.8 17.5a2.5 2.5 0 0 1-2.5 2.8H8.2a2.5 2.5 0 0 1-2.5-2.8l1.8-17.5z"
        fill={AUTH_COLORS.primary}
      />
      <Path
        d="M13.5 21.5l3 3 6-6.2"
        stroke="#FFFFFF"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function AuthBackdropCircles() {
  return (
    <View
      style={styles.backdropWrap}
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <View style={styles.decorCircleOuter} />
      <View style={styles.decorCircleInner} />
    </View>
  );
}

export function AuthHeader({ onBack, onSkip, topPadding = 16 }) {
  const { width } = useWindowDimensions();
  const isSmallPhone = width <= 375;

  return (
    <View style={[styles.headerRow, isSmallPhone && styles.headerRowSmall, { paddingTop: topPadding }]}>
      <View style={styles.headerSideLeft}>
        <Pressable
          onPress={onBack}
          style={({ pressed }) => [styles.backCircleBtn, pressed && styles.pressedSoft]}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <ChevronLeftIcon size={19} color={AUTH_COLORS.primary} />
        </Pressable>
      </View>

      <View style={styles.logoCenterWrap} accessibilityLabel="Macra">
        <Image
          source={MACRA_WORDMARK}
          style={isSmallPhone ? styles.brandWordmarkSmall : styles.brandWordmark}
          resizeMode="contain"
        />
      </View>

      <View style={styles.headerSideRight}>
        {onSkip ? (
          <Pressable
            onPress={onSkip}
            style={({ pressed }) => [styles.skipPillBtn, pressed && styles.pressedSoft]}
            accessibilityRole="button"
            accessibilityLabel="Skip sign in"
          >
            <AppText style={styles.skipText}>Skip</AppText>
          </Pressable>
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>
    </View>
  );
}

export function AuthChip({ label, icon = null, style }) {
  return (
    <View style={[styles.chipPill, style]}>
      {icon ? <View style={styles.chipIconWrap}>{icon}</View> : null}
      <AppText style={styles.chipText}>{label}</AppText>
    </View>
  );
}

export function AuthPrimaryButton({ title, onPress, disabled, loading, compact = false, style }) {
  const isDisabled = Boolean(disabled || loading);
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: Boolean(loading) }}
      style={({ pressed }) => [
        styles.primaryBtn,
        compact && styles.primaryBtnCompact,
        isDisabled ? styles.primaryBtnDisabled : styles.primaryBtnActive,
        pressed && !isDisabled && styles.primaryBtnPressed,
        style,
      ]}
    >
      {loading ? (
        <View style={styles.primaryBtnInner}>
          <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
          <AppText style={styles.primaryBtnText}>{title}</AppText>
        </View>
      ) : (
        <View style={styles.primaryBtnInner}>
          <AppText style={[styles.primaryBtnText, isDisabled && styles.primaryBtnTextDisabled]}>
            {title}
          </AppText>
          <View style={styles.primaryBtnArrow}>
            <ArrowRightIcon size={18} color={isDisabled ? '#FFFFFF' : '#FFFFFF'} />
          </View>
        </View>
      )}
    </Pressable>
  );
}

export function AuthPromoStrip({ badge, title, description, compact = false, style }) {
  return (
    <View style={[styles.promoStrip, compact && styles.promoStripCompact, style]}>
      <View style={[styles.promoCircle, compact && styles.promoCircleCompact]}>{badge}</View>
      <View style={styles.promoTextWrap}>
        <AppText style={styles.promoTitle}>{title}</AppText>
        <AppText style={styles.promoDesc}>{description}</AppText>
      </View>
    </View>
  );
}

export function AuthSecurityNote({ text, bottomPadding = 16 }) {
  return (
    <View style={[styles.securityRow, { paddingBottom: bottomPadding }]}>
      <LockIcon size={13} color={AUTH_COLORS.muted} />
      <AppText style={styles.securityText}>{text}</AppText>
    </View>
  );
}

const FONT_HEAD = typography.headingFontFamily;
const FONT_BODY = typography.bodyFontFamily;

const styles = StyleSheet.create({
  backdropWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 260,
    overflow: 'hidden',
  },
  decorCircleOuter: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: AUTH_COLORS.blushCircleOuter,
    top: -80,
    right: -80,
  },
  decorCircleInner: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: AUTH_COLORS.blushCircleInner,
    top: -20,
    right: -20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 10,
    zIndex: 10,
  },
  headerRowSmall: {
    paddingHorizontal: 14,
  },
  headerSideLeft: {
    width: 66,
    alignItems: 'flex-start',
  },
  headerSideRight: {
    width: 66,
    alignItems: 'flex-end',
  },
  logoCenterWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandWordmark: {
    width: 122,
    height: 40,
  },
  brandWordmarkSmall: {
    width: 108,
    height: 35,
  },
  backCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: AUTH_COLORS.border,
    shadowColor: '#780A3C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 3,
  },
  skipPillBtn: {
    minWidth: 60,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: AUTH_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#780A3C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 3,
  },
  skipText: {
    color: AUTH_COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
    fontFamily: FONT_HEAD,
  },
  headerSpacer: {
    width: 44,
    height: 44,
  },
  pressedSoft: {
    opacity: 0.8,
    transform: [{ scale: 0.96 }],
  },
  chipPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AUTH_COLORS.blushSoft,
    borderWidth: 1,
    borderColor: AUTH_COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipIconWrap: {
    marginRight: 6,
  },
  chipText: {
    color: AUTH_COLORS.deepPink,
    fontSize: 12,
    fontWeight: '700',
    fontFamily: FONT_HEAD,
    letterSpacing: 0.1,
  },
  primaryBtn: {
    width: '100%',
    height: 56,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnCompact: {
    height: 52,
  },
  primaryBtnActive: {
    backgroundColor: AUTH_COLORS.primary,
    shadowColor: AUTH_COLORS.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 5,
  },
  primaryBtnDisabled: {
    backgroundColor: '#F3B4D1',
    opacity: 0.8,
  },
  primaryBtnPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  primaryBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: FONT_HEAD,
    letterSpacing: 0.1,
  },
  primaryBtnTextDisabled: {
    color: '#FFFFFF',
  },
  primaryBtnArrow: {
    marginLeft: 8,
  },
  promoStrip: {
    marginHorizontal: 16,
    marginTop: 14,
    backgroundColor: AUTH_COLORS.blushSoft,
    borderWidth: 1,
    borderColor: AUTH_COLORS.border,
    borderRadius: 22,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  promoStripCompact: {
    marginHorizontal: 14,
    padding: 12,
    borderRadius: 18,
  },
  promoCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    flexShrink: 0,
    shadowColor: '#780A3C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  promoCircleCompact: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginRight: 10,
  },
  promoTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  promoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: AUTH_COLORS.ink,
    fontFamily: FONT_HEAD,
    marginBottom: 4,
  },
  promoDesc: {
    fontSize: 12,
    lineHeight: 18.5,
    color: AUTH_COLORS.promoBody,
    fontFamily: FONT_BODY,
  },
  securityRow: {
    marginTop: 'auto',
    paddingTop: 14,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  securityText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '500',
    color: AUTH_COLORS.muted,
    fontFamily: FONT_BODY,
  },
});
