/**
 * Macra Food — Coupon Celebration Modal
 * Matches the clean inline-apply celebration flow:
 * - Animated confetti burst (ribbons, circles, diamonds) rising from the top of the card
 * - Checkmark badge
 * - "'CODE' applied"
 * - Bold "You saved ₹X"
 * - Interactive "Woohoo! Thanks" button
 */

import React, { useEffect, useRef } from 'react';
import {
  Modal,
  View,
  StyleSheet,
  Animated,
  Pressable,
  Platform,
} from 'react-native';
import AppText from './AppText';
import AppIcon from './AppIcon';
import { colors, radius, spacing } from '../../theme';
import { fontMetrics } from '../../theme/typography';

const CONFETTI_PIECES = [
  { x: -120, y: -78, color: '#FF2B85', w: 10, h: 10, rot: -45, shape: 'square' },
  { x: -96, y: -112, color: '#F59E0B', w: 6, h: 22, rot: -28, shape: 'ribbon' },
  { x: -72, y: -64, color: '#10B981', w: 9, h: 9, rot: 20, shape: 'circle' },
  { x: -56, y: -124, color: '#8B5CF6', w: 10, h: 6, rot: 40, shape: 'rect' },
  { x: -34, y: -92, color: '#38BDF8', w: 8, h: 8, rot: -15, shape: 'square' },
  { x: -16, y: -130, color: '#FF2B85', w: 6, h: 20, rot: 18, shape: 'ribbon' },
  { x: 6, y: -102, color: '#F59E0B', w: 9, h: 9, rot: 55, shape: 'circle' },
  { x: 26, y: -128, color: '#10B981', w: 11, h: 7, rot: -35, shape: 'rect' },
  { x: 46, y: -86, color: '#8B5CF6', w: 9, h: 9, rot: 22, shape: 'square' },
  { x: 66, y: -118, color: '#FF70AD', w: 6, h: 22, rot: 34, shape: 'ribbon' },
  { x: 88, y: -72, color: '#38BDF8', w: 10, h: 10, rot: -50, shape: 'circle' },
  { x: 114, y: -104, color: '#FF2B85', w: 11, h: 7, rot: 28, shape: 'rect' },
  { x: -132, y: -38, color: '#10B981', w: 8, h: 8, rot: 65, shape: 'square' },
  { x: 128, y: -42, color: '#F59E0B', w: 6, h: 18, rot: -40, shape: 'ribbon' },
  { x: -84, y: -30, color: '#FF70AD', w: 8, h: 8, rot: 15, shape: 'circle' },
  { x: 82, y: -26, color: '#8B5CF6', w: 10, h: 6, rot: -22, shape: 'rect' },
];

export default function CouponCelebration({
  visible,
  code,
  discount = 0,
  duration = 4000,
  onClose,
}) {
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.8)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const badgeScale = useRef(new Animated.Value(0.35)).current;
  const burstProgress = useRef(new Animated.Value(0)).current;
  const closedRef = useRef(false);

  const dismissOnce = () => {
    if (closedRef.current) return;
    closedRef.current = true;
    onClose?.();
  };

  useEffect(() => {
    if (!visible) {
      closedRef.current = false;
      return undefined;
    }

    closedRef.current = false;
    backdropOpacity.setValue(0);
    cardScale.setValue(0.8);
    cardOpacity.setValue(0);
    badgeScale.setValue(0.35);
    burstProgress.setValue(0);

    const useNativeDriver = Platform.OS !== 'web';

    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver,
      }),
      Animated.spring(cardScale, {
        toValue: 1,
        friction: 7,
        tension: 95,
        useNativeDriver,
      }),
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver,
      }),
      Animated.spring(badgeScale, {
        toValue: 1,
        friction: 5,
        tension: 125,
        useNativeDriver,
      }),
      Animated.timing(burstProgress, {
        toValue: 1,
        duration: 1400,
        useNativeDriver,
      }),
    ]).start();

    const timer = setTimeout(() => {
      dismissOnce();
    }, duration);

    return () => clearTimeout(timer);
  }, [visible, code, duration, backdropOpacity, cardScale, cardOpacity, badgeScale, burstProgress]);

  if (!visible) return null;

  const numericDiscount = Number(discount) || 0;
  const formattedDiscount =
    numericDiscount % 1 === 0 ? numericDiscount.toFixed(0) : numericDiscount.toFixed(2);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={dismissOnce}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFillObject}
          onPress={dismissOnce}
          accessibilityRole="button"
          accessibilityLabel="Close coupon applied popup"
        >
          <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]} />
        </Pressable>

        <View style={styles.centerWrap} pointerEvents="box-none">
          {/* Confetti burst emerging from the top of the card */}
          <View style={styles.confettiOrigin} pointerEvents="none">
            {CONFETTI_PIECES.map((p, idx) => {
              const translateX = burstProgress.interpolate({
                inputRange: [0, 0.65, 1],
                outputRange: [0, p.x * 0.92, p.x],
              });
              const translateY = burstProgress.interpolate({
                inputRange: [0, 0.55, 1],
                outputRange: [18, p.y, p.y + 24],
              });
              const scale = burstProgress.interpolate({
                inputRange: [0, 0.2, 0.85, 1],
                outputRange: [0.25, 1.15, 0.95, 0.65],
              });
              const opacity = burstProgress.interpolate({
                inputRange: [0, 0.12, 0.82, 1],
                outputRange: [0, 1, 0.95, 0],
              });
              const rotate = burstProgress.interpolate({
                inputRange: [0, 1],
                outputRange: [`${p.rot * 0.2}deg`, `${p.rot * 2.1}deg`],
              });

              return (
                <Animated.View
                  key={`${idx}-${p.color}`}
                  style={[
                    styles.confettiPiece,
                    {
                      width: p.w,
                      height: p.h,
                      borderRadius: p.shape === 'circle' ? p.w / 2 : p.shape === 'ribbon' ? 3 : 2,
                      backgroundColor: p.color,
                      opacity,
                      transform: [{ translateX }, { translateY }, { scale }, { rotate }],
                    },
                  ]}
                />
              );
            })}
          </View>

          <Animated.View
            style={[
              styles.card,
              {
                opacity: cardOpacity,
                transform: [{ scale: cardScale }],
              },
            ]}
          >
            <Animated.View style={[styles.badgeCircle, { transform: [{ scale: badgeScale }] }]}>
              <AppIcon name="check" size={28} color="#FFFFFF" />
            </Animated.View>

            <AppText variant="body" weight="bold" color={colors.textPrimary} style={styles.codeLine}>
              {`'${code}' applied`}
            </AppText>

            <AppText variant="title1" weight="heavy" color={colors.forestGreenDark} style={styles.savingsTitle}>
              You saved ₹{formattedDiscount}
            </AppText>

            <Pressable
              onPress={dismissOnce}
              style={({ pressed }) => [styles.actionBtn, pressed && styles.actionBtnPressed]}
              accessibilityRole="button"
              accessibilityLabel="Woohoo Thanks"
            >
              <AppText variant="body" weight="heavy" color={colors.accent}>
                Woohoo! Thanks
              </AppText>
            </Pressable>
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26, 11, 20, 0.45)',
  },
  centerWrap: {
    width: '100%',
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confettiOrigin: {
    position: 'absolute',
    top: 12,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  confettiPiece: {
    position: 'absolute',
  },
  card: {
    width: '100%',
    maxWidth: 336,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingTop: spacing.xl + 4,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F6DCE8',
    shadowColor: '#1A0B14',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.2,
    shadowRadius: 26,
    elevation: 14,
  },
  badgeCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  codeLine: {
    ...fontMetrics('callout'),
    marginBottom: 6,
    textAlign: 'center',
  },
  savingsTitle: {
    ...fontMetrics('title1'),
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  actionBtn: {
    width: '100%',
    height: 48,
    borderRadius: radius.md || 12,
    backgroundColor: '#FFF1F7',
    borderWidth: 1,
    borderColor: '#FFCAE4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
});
