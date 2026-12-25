/**
 * Macra Meals — Animated Floating Order Tracker Pill
 * Dark floating pill (#14121F) docked cleanly above the bottom nav / Menu FAB.
 * Includes animated 3D-style inline SVG icons for all 5 order stages:
 *   confirmed | preparing | ready | on_the_way | delivered
 * Respects prefers-reduced-motion / AccessibilityInfo.isReduceMotionEnabled.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import AppText from '../common/AppText';
import { formatEtaRange, rangeFrom } from '../../utils/eta';
import { fontMetrics, fontStyle } from '../../theme/typography';

const TOKENS = {
  ink: '#FFFFFF',
  darkTile: '#FFF1F6',
  darkDivider: '#FFE3F0',
  brandPink: '#FF2B85',
  brandPinkDeep: '#D90F6E',
  pinkLight: '#F3A6CB',
  mutedLight: '#64748B',
  titleInk: '#181516',
  border: '#FFCAE4',
  success: '#12A06A',
  successSoft: '#E8F6EF',
};

export function orderStageFromStatus(status) {
  const s = String(status || '').toUpperCase();
  if (s === 'DELIVERED') return 'delivered';
  if (s === 'OUT_FOR_DELIVERY') return 'on_the_way';
  if (s === 'READY_FOR_PICKUP' || s === 'READY' || s === 'PICKUP') return 'ready';
  if (s === 'PREPARING' || s === 'COOKING') return 'preparing';
  if (s === 'CONFIRMED' || s === 'ACCEPTED') return 'confirmed';
  return null;
}

const STAGE_PROGRESS = {
  confirmed: 0.2,
  preparing: 0.45,
  ready: 0.68,
  on_the_way: 0.88,
  delivered: 1,
};

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let active = true;
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReduced(mq.matches);
      const handler = (e) => setReduced(e.matches);
      mq.addEventListener?.('change', handler);
      return () => mq.removeEventListener?.('change', handler);
    }
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((val) => active && setReduced(Boolean(val)))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (val) => {
      if (active) setReduced(Boolean(val));
    });
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, []);
  return reduced;
}

function useLoopValue(reduced, duration = 2200) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) {
      anim.setValue(0.5);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.timing(anim, {
        toValue: 1,
        duration,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: Platform.OS !== 'web',
      })
    );
    loop.start();
    return () => loop.stop();
  }, [anim, duration, reduced]);
  return anim;
}

function ConfirmedIcon({ reduced }) {
  const anim = useLoopValue(reduced, 2400);
  const bobY = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -3, 0] });
  const rippleScale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.55] });
  const rippleOpacity = anim.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.65, 0.3, 0] });

  return (
    <View style={styles.iconStage}>
      <Animated.View style={{ transform: [{ translateY: bobY }] }}>
        <Svg width={42} height={42} viewBox="0 0 42 42" fill="none">
          <Rect x="7" y="5" width="24" height="31" rx="5" fill="#FFFFFF" stroke="#F3A6CB" strokeWidth={1.2} />
          <Path d="M7 10a5 5 0 015-5h14a5 5 0 015 5v3H7v-3z" fill={TOKENS.brandPink} />
          <Rect x="12" y="18" width="14" height="2.4" rx="1.2" fill="#E1DDE9" />
          <Rect x="12" y="23" width="11" height="2.4" rx="1.2" fill="#E1DDE9" />
          <Rect x="12" y="28" width="8" height="2.4" rx="1.2" fill="#E1DDE9" />
        </Svg>
      </Animated.View>
      <View style={styles.badgeAnchor}>
        {!reduced && (
          <Animated.View
            style={[
              styles.rippleRing,
              { borderColor: TOKENS.success, transform: [{ scale: rippleScale }], opacity: rippleOpacity },
            ]}
          />
        )}
        <View style={[styles.miniCheckBadge, { backgroundColor: TOKENS.success }]}>
          <Svg width={10} height={10} viewBox="0 0 12 12" fill="none">
            <Path d="M2.5 6.3l2.2 2.2 4.8-5" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </View>
      </View>
    </View>
  );
}

function PreparingIcon({ reduced }) {
  const anim = useLoopValue(reduced, 2200);
  const tomato1Y = anim.interpolate({ inputRange: [0, 0.4, 0.7, 1], outputRange: [0, -5, 0, 0] });
  const tomato2Y = anim.interpolate({ inputRange: [0, 0.25, 0.65, 1], outputRange: [0, 0, -5, 0] });
  const steamY = anim.interpolate({ inputRange: [0, 1], outputRange: [2, -6] });
  const steamOpacity = anim.interpolate({ inputRange: [0, 0.35, 0.85, 1], outputRange: [0, 0.85, 0.3, 0] });

  return (
    <View style={styles.iconStage}>
      <Animated.View
        style={[
          styles.steamLayer,
          { opacity: reduced ? 0.65 : steamOpacity, transform: [{ translateY: reduced ? -2 : steamY }] },
        ]}
      >
        <Svg width={36} height={14} viewBox="0 0 36 14" fill="none">
          <Path d="M10 12c-1.5-2 1.5-4 0-6" stroke="#D90F6E" strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M18 11c-1.5-2.2 1.5-4.4 0-6.6" stroke="#D90F6E" strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M26 12c-1.5-2 1.5-4 0-6" stroke="#D90F6E" strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
      </Animated.View>
      <View style={styles.tomatoRow}>
        <Animated.View style={[styles.tomatoDot, { transform: [{ translateY: tomato1Y }] }]} />
        <Animated.View style={[styles.tomatoDot, { backgroundColor: '#F97316', transform: [{ translateY: tomato2Y }] }]} />
      </View>
      <Svg width={40} height={26} viewBox="0 0 40 26" fill="none" style={{ marginTop: 10 }}>
        <Circle cx="13" cy="9" r="5" fill="#22C55E" />
        <Circle cx="20" cy="7.5" r="5.5" fill="#16A34A" />
        <Circle cx="27" cy="9" r="5" fill="#4ADE80" />
        <Path d="M5 10h30c0 8.5-6.7 13.5-15 13.5S5 18.5 5 10z" fill="#FFFFFF" stroke="#F3A6CB" strokeWidth={1.4} />
        <Rect x="4" y="9" width="32" height="2.6" rx="1.3" fill={TOKENS.brandPink} />
      </Svg>
    </View>
  );
}

function ReadyIcon({ reduced }) {
  const anim = useLoopValue(reduced, 2300);
  const bobY = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -2.5, 0] });
  const badgeScale = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.12, 1] });

  return (
    <View style={styles.iconStage}>
      <Animated.View style={{ transform: [{ translateY: bobY }] }}>
        <Svg width={40} height={42} viewBox="0 0 40 42" fill="none">
          <Defs>
            <LinearGradient id="bagFront" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FF5CA2" />
              <Stop offset="1" stopColor={TOKENS.brandPinkDeep} />
            </LinearGradient>
          </Defs>
          <Path d="M13 13V9.5a7 7 0 0114 0V13" stroke="#D90F6E" strokeWidth={2.5} strokeLinecap="round" />
          <Path d="M7 13h19l1.5 23a2 2 0 01-2 2H8.5a2 2 0 01-2-2L7 13z" fill="url(#bagFront)" />
          <Path d="M26 13h7l1.2 21.5a2 2 0 01-1.6 2.1L27.5 38 26 13z" fill="#B80C5A" />
          <Path d="M7 13h26l-2.5 3.5H9.5L7 13z" fill="#FF8EC0" />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.badgeAnchor, { transform: [{ scale: badgeScale }] }]}>
        <View style={[styles.miniCheckBadge, { backgroundColor: TOKENS.success }]}>
          <Svg width={10} height={10} viewBox="0 0 12 12" fill="none">
            <Path d="M2.5 6.3l2.2 2.2 4.8-5" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </View>
      </Animated.View>
    </View>
  );
}

function OnTheWayIcon({ reduced }) {
  const anim = useLoopValue(reduced, 1800);
  const bounceY = anim.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, -1.5, 0, -1.5, 0] });
  const linesX = anim.interpolate({ inputRange: [0, 1], outputRange: [4, -5] });
  const linesOpacity = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.3, 0.9, 0.3] });

  return (
    <View style={styles.iconStage}>
      <Animated.View
        style={[
          styles.speedLines,
          { opacity: reduced ? 0.6 : linesOpacity, transform: [{ translateX: reduced ? 0 : linesX }] },
        ]}
      >
        <View style={[styles.speedLine, { width: 10 }]} />
        <View style={[styles.speedLine, { width: 14 }]} />
        <View style={[styles.speedLine, { width: 8 }]} />
      </Animated.View>
      <Animated.View style={{ transform: [{ translateY: bounceY }], marginLeft: 4 }}>
        <Svg width={42} height={36} viewBox="0 0 42 36" fill="none">
          <Rect x="7" y="10" width="12" height="10" rx="2.5" fill={TOKENS.brandPink} />
          <Circle cx="23" cy="9" r="3.2" fill="#4A2B3A" />
          <Path d="M18 14h6l4 7h4" stroke="#4A2B3A" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M9 22h18l4 4H11l-2-4z" fill={TOKENS.brandPink} />
          <Circle cx="13" cy="28" r="4.5" stroke="#4A2B3A" strokeWidth={2.2} fill="#FFFFFF" />
          <Circle cx="31" cy="28" r="4.5" stroke="#4A2B3A" strokeWidth={2.2} fill="#FFFFFF" />
        </Svg>
      </Animated.View>
    </View>
  );
}

function DeliveredIcon({ reduced }) {
  const anim = useLoopValue(reduced, 2200);
  const pulse = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.08, 1] });
  const rippleScale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.5] });
  const rippleOpacity = anim.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.65, 0.3, 0] });

  return (
    <View style={styles.iconStage}>
      {!reduced && (
        <Animated.View
          style={[
            styles.bigRipple,
            { borderColor: TOKENS.success, transform: [{ scale: rippleScale }], opacity: rippleOpacity },
          ]}
        />
      )}
      <View style={[styles.confettiDot, { top: 4, left: 6, backgroundColor: '#FACC15' }]} />
      <View style={[styles.confettiDot, { top: 8, right: 4, backgroundColor: TOKENS.brandPink }]} />
      <View style={[styles.confettiDot, { bottom: 6, left: 8, backgroundColor: '#38BDF8' }]} />
      <Animated.View style={[styles.deliveredSphere, { transform: [{ scale: pulse }] }]}>
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
          <Path d="M5 12.5l4.2 4.2L19 7" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Animated.View>
    </View>
  );
}

function StageIcon({ stage, reduced }) {
  switch (stage) {
    case 'preparing':
      return <PreparingIcon reduced={reduced} />;
    case 'ready':
      return <ReadyIcon reduced={reduced} />;
    case 'on_the_way':
      return <OnTheWayIcon reduced={reduced} />;
    case 'delivered':
      return <DeliveredIcon reduced={reduced} />;
    case 'confirmed':
    default:
      return <ConfirmedIcon reduced={reduced} />;
  }
}

export default function FloatingTrackerPill({ order, etaText: etaTextProp = null, onPress, style }) {
  const reduced = useReducedMotion();
  const stage = orderStageFromStatus(order?.status);
  const progressAnim = useRef(new Animated.Value(stage ? STAGE_PROGRESS[stage] : 0.2)).current;
  const dotOpacity = useLoopValue(reduced, 1400).interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 0.35, 1],
  });

  useEffect(() => {
    if (!stage) return;
    Animated.timing(progressAnim, {
      toValue: STAGE_PROGRESS[stage],
      duration: reduced ? 0 : 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progressAnim, reduced, stage]);

  const copy = useMemo(() => {
    const riderName = order?.riderName || order?.deliveryTask?.riderName || '';
    const etaText = etaTextProp || formatEtaRange(rangeFrom(order)) || '';
    switch (stage) {
      case 'preparing':
        return {
          title: 'Preparing your meal',
          sub: etaText ? `Arriving in ${etaText}` : 'Fresh, made to your macros',
          cta: 'Track',
          isDelivered: false,
        };
      case 'ready':
        return {
          title: 'Ready for pickup',
          sub: etaText ? `Rider picking up · ${etaText}` : 'Rider picking up your order',
          cta: 'Track',
          isDelivered: false,
        };
      case 'on_the_way':
        return {
          title: 'Out for delivery',
          sub: [riderName, etaText ? `${etaText} away` : 'On the way'].filter(Boolean).join(' · '),
          cta: 'Track',
          isDelivered: false,
        };
      case 'delivered':
        return {
          title: 'Delivered fresh',
          sub: 'How was your meal?',
          cta: 'Rate',
          isDelivered: true,
        };
      case 'confirmed':
      default:
        return {
          title: 'Order confirmed',
          sub: etaText ? `Arriving in ${etaText}` : 'Kitchen has your ticket',
          cta: 'Track',
          isDelivered: false,
        };
    }
  }, [order, stage, etaTextProp]);

  if (!order || !stage) return null;

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.outerWrap}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${copy.title}. ${copy.sub}. Tap to ${copy.cta.toLowerCase()}.`}
        style={({ pressed }) => [styles.pill, pressed && { opacity: 0.94, transform: [{ scale: 0.985 }] }]}
      >
        <View style={styles.iconTile}>
          <View style={styles.iconScaleWrap}>
            <StageIcon stage={stage} reduced={reduced} />
          </View>
        </View>

        <View style={styles.textCol}>
          <View style={styles.titleRow}>
            <Animated.View
              style={[
                styles.statusDot,
                {
                  backgroundColor: copy.isDelivered ? TOKENS.success : TOKENS.brandPink,
                  opacity: reduced ? 1 : dotOpacity,
                },
              ]}
            />
            <AppText style={styles.titleText} numberOfLines={1}>
              {copy.title}
            </AppText>
          </View>
          <AppText style={styles.subtitleText} numberOfLines={1}>
            {copy.sub}
          </AppText>
        </View>

        <View style={[styles.ctaBtn, copy.isDelivered && styles.ctaBtnDelivered]}>
          {copy.isDelivered ? (
            <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" style={{ marginRight: 5 }}>
              <Path
                d="M12 2.6l2.85 5.77 6.37.93-4.61 4.49 1.09 6.35L12 17.14l-5.7 3 1.09-6.35-4.61-4.49 6.37-.93L12 2.6z"
                fill="#D97706"
                stroke="#D97706"
                strokeWidth={1.6}
                strokeLinejoin="round"
              />
            </Svg>
          ) : null}
          <AppText style={[styles.ctaText, copy.isDelivered && styles.ctaTextDelivered]}>
            {copy.cta}
          </AppText>
          {!copy.isDelivered ? (
            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" style={{ marginLeft: 3 }}>
              <Path d="M9 18l6-6-6-6" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          ) : null}
        </View>

        {/* Bottom 3px animated progress bar */}
        <View style={styles.progressTrack} pointerEvents="none">
          <Animated.View
            style={[
              styles.progressFill,
              {
                width: progressWidth,
                backgroundColor: copy.isDelivered ? TOKENS.success : TOKENS.brandPink,
              },
            ]}
          />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    width: '88%',
    maxWidth: 320,
    alignSelf: 'center',
    marginBottom: 8,
  },
  pill: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.ink,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: TOKENS.border,
    minHeight: 50,
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 8,
    overflow: 'hidden',
    shadowColor: '#780A3C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 5,
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: TOKENS.darkTile,
    borderWidth: 1,
    borderColor: TOKENS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
    flexShrink: 0,
    overflow: 'hidden',
  },
  iconScaleWrap: {
    transform: [{ scale: 0.68 }],
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconStage: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeAnchor: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniCheckBadge: {
    width: 17,
    height: 17,
    borderRadius: 8.5,
    borderWidth: 1.5,
    borderColor: TOKENS.darkTile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rippleRing: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
  },
  bigRipple: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
  },
  steamLayer: {
    position: 'absolute',
    top: 1,
    alignItems: 'center',
  },
  tomatoRow: {
    position: 'absolute',
    top: 12,
    flexDirection: 'row',
    gap: 5,
    zIndex: 2,
  },
  tomatoDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#EF4444',
  },
  speedLines: {
    position: 'absolute',
    left: 0,
    top: 18,
    gap: 3,
  },
  speedLine: {
    height: 2,
    borderRadius: 1,
    backgroundColor: TOKENS.pinkLight,
  },
  confettiDot: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  deliveredSphere: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: TOKENS.success,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#6EE7B7',
  },
  textCol: {
    flex: 1,
    minWidth: 0,
    paddingRight: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    flexShrink: 0,
  },
  titleText: {
    ...fontStyle('caption', 700),
    color: TOKENS.titleInk,
    flexShrink: 1,
  },
  subtitleText: {
    ...fontMetrics('micro'),
    color: TOKENS.mutedLight,
    marginTop: 1,
  },
  ctaBtn: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: TOKENS.brandPink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  ctaBtnDelivered: {
    backgroundColor: TOKENS.successSoft,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  ctaText: {
    ...fontStyle('micro', 700),
    color: '#FFFFFF',
  },
  ctaTextDelivered: {
    color: '#0B7A4B',
  },
  progressTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 2,
    backgroundColor: TOKENS.darkDivider,
  },
  progressFill: {
    height: 2,
    borderRadius: 2,
  },
});
