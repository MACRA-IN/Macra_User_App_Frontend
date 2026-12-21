/**
 * Macra Food — Order Confirmation / Verified Screen (Screen 9)
 * Features:
 * - Beautiful, fluid centered spring & pulse confirmation animation
 * - Perfectly centered vertically without bottom buttons
 * - Extended animation timing with seamless automatic transition to Live Order Tracking
 * - Responsive 402px container
 * - ZERO emojis (100% Lucide vector icons)
 */

import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Easing,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isCodOrder, paymentLabel } from '../utils/orderPayment';
import { StatusBar } from 'expo-status-bar';
import { colors, typography, shadows } from '../theme';
import { animeEasings, easings } from '../theme/motion';
import { AppText, AppIcon, LoadingIndicator } from '../components';
import orderRepository from '../repositories/orderRepository';

export default function PaymentSuccessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const isMobile = width <= 480;

  const [order, setOrder] = useState(null);
  const [creatingOrder, setCreatingOrder] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // Smooth entrance animations with increased, luxurious timing
  const scaleAnim = useRef(new Animated.Value(0.25)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(35)).current;
  const pulseRingAnim = useRef(new Animated.Value(1)).current;

  // The order was already placed by the payment step; this screen only loads it.
  const orderId = params.orderId;
  const amount = order?.cashToCollect ?? order?.totalAmount ?? params.amount ?? '';
  const paidOnline = order ? !isCodOrder(order) : params.method === 'ONLINE';

  useEffect(() => {
    // Elegant, smooth entrance timing powered by Anime.js physics
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        ...easings.bouncySpringConfig,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 550,
        easing: animeEasings.outExpo,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 550,
        easing: animeEasings.outExpo,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();

    // Gentle pulsing halo with Anime.js inOutSine curve
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseRingAnim, {
          toValue: 1.22,
          duration: 1300,
          easing: animeEasings.inOutSine,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulseRingAnim, {
          toValue: 1,
          duration: 1300,
          easing: animeEasings.inOutSine,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    pulseLoop.start();

    loadPlacedOrder();

    return () => pulseLoop.stop();
  }, []);

  const loadPlacedOrder = async () => {
    if (!orderId) {
      router.replace(params.fromCheckout === '1' ? '/home' : '/orders');
      return;
    }
    try {
      setCreatingOrder(true);
      const res = await orderRepository.getOrderById(orderId);
      if (res?.order) {
        const fetched = res.order;
        const isOnlineOrder = !isCodOrder(fetched);
        const payStat = String(fetched.paymentStatus || '').toUpperCase();
        if (isOnlineOrder && payStat !== 'CAPTURED' && fetched.status !== 'CONFIRMED') {
          router.replace({
            pathname: fetched.status === 'PAYMENT_FAILED' ? '/payment-failed' : '/payment-pending',
            params: { orderId: fetched.id || orderId, fromCheckout: '1' },
          });
          return;
        }
        setOrder(fetched);
      } else {
        setLoadError('Order placed! Opening live tracking...');
      }
      setTimeout(() => {
        router.replace({
          pathname: '/order-tracking',
          params: {
            orderId: res?.order?.id || orderId,
            fromCheckout: '1',
          },
        });
      }, 1800);
    } catch (err) {
      setLoadError('Order placed! Opening live tracking...');
      setTimeout(() => {
        router.replace({
          pathname: '/order-tracking',
          params: {
            orderId,
            fromCheckout: '1',
          },
        });
      }, 1800);
    } finally {
      setCreatingOrder(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="dark" translucent={false} backgroundColor="#F7F5EF" />

      <View
        style={[
          styles.viewportContainer,
          isMobile ? styles.mobileFrame : styles.desktopFrame,
        ]}
      >
        <View style={styles.contentCenter}>
          {/* Animated Celebration Icon with Soft Sage Halo */}
          <View style={styles.badgeWrap}>
            <Animated.View
              style={[
                styles.pulseHalo,
                {
                  transform: [{ scale: pulseRingAnim }],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.checkCircle,
                {
                  transform: [{ scale: scaleAnim }],
                  opacity: fadeAnim,
                },
              ]}
            >
              <AppIcon name="check" size={38} color="#FFFFFF" />
            </Animated.View>
          </View>

          {/* Smooth Fade & Slide for Order Details */}
          <Animated.View
            style={[
              styles.textBlock,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <AppText
              variant="h1"
              weight="heavy"
              color={colors.primary}
              style={styles.mainHeading}
            >
              Order placed
            </AppText>
            <AppText
              variant="body"
              color="#59675E"
              align="center"
              style={styles.subHeading}
            >
              {paidOnline
                ? `Payment received${amount !== '' ? ` (₹${amount})` : ''}. The kitchen will confirm your order shortly.`
                : amount !== ''
                  ? `Pay ₹${amount} in cash when your order arrives. The kitchen will confirm it shortly.`
                  : 'Pay in cash when your order arrives. The kitchen will confirm it shortly.'}
            </AppText>

            {creatingOrder ? (
              <LoadingIndicator style={styles.loader} />
            ) : loadError ? (
              <AppText variant="caption" color="#59675E" align="center">
                {loadError}
              </AppText>
            ) : order ? (
              <View style={styles.ticketCard}>
                <View style={styles.ticketTopRow}>
                  <View style={styles.badgeLive}>
                    <View style={styles.greenDot} />
                    <AppText variant="tiny" weight="bold" color={colors.primary}>
                      Waiting for kitchen
                    </AppText>
                  </View>
                  <AppText variant="caption" weight="heavy" color={colors.primary}>
                    {order.displayCode || order.orderCode || order.id}
                  </AppText>
                </View>

                <View style={styles.infoRow}>
                  <AppText variant="caption" color="#59675E">
                    Fulfilling Hub:
                  </AppText>
                  <AppText variant="caption" weight="bold" color="#183029">
                    {order.kitchenName}
                  </AppText>
                </View>

                <View style={styles.infoRow}>
                  <AppText variant="caption" color="#59675E">
                    Estimated Arrival:
                  </AppText>
                  <AppText variant="caption" weight="bold" color={colors.primary}>
                    {order.estimatedDeliveryMinutes ? `~${order.estimatedDeliveryMinutes} mins` : 'Shown on tracking'}
                  </AppText>
                </View>

                <View style={styles.infoRow}>
                  <AppText variant="caption" color="#59675E">
                    Delivery Destination:
                  </AppText>
                  <AppText
                    variant="caption"
                    weight="bold"
                    color="#183029"
                    numberOfLines={1}
                    style={styles.addrText}
                  >
                    {order.deliveryAddress}
                  </AppText>
                </View>

                <View style={styles.ticketDivider} />

                <View style={styles.infoRow}>
                  <AppText variant="caption" color="#59675E">
                    Payment:
                  </AppText>
                  <AppText variant="tiny" weight="bold" color="#59675E">
                    {paymentLabel(order) || 'Cash on Delivery'}
                  </AppText>
                </View>

                {/* Connecting to live tracking transition hint */}
                <View style={styles.transitionHintRow}>
                  <View style={styles.pulseDot} />
                  <AppText variant="tiny" weight="bold" color={colors.primary}>
                    Connecting to live delivery tracking...
                  </AppText>
                </View>
              </View>
            ) : null}
          </Animated.View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  viewportContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mobileFrame: {
    width: '100%',
  },
  desktopFrame: {
    maxWidth: 402,
    width: '100%',
    alignSelf: 'center',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#EAEAEA',
  },
  contentCenter: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: Platform.OS === 'ios' ? 44 : 28,
  },
  badgeWrap: {
    width: 104,
    height: 104,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  pulseHalo: {
    position: 'absolute',
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: 'rgba(255, 43, 133, 0.12)',
  },
  checkCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.elevated,
  },
  textBlock: {
    width: '100%',
    alignItems: 'center',
  },
  mainHeading: {
    fontSize: 32,
    lineHeight: 34,
    letterSpacing: -0.6,
    fontFamily: typography.headingFontFamily,
    textAlign: 'center',
    marginBottom: 6,
  },
  subHeading: {
    fontSize: 14,
    lineHeight: 20,
    color: '#64748B',
    marginBottom: 24,
    paddingHorizontal: 12,
  },
  loader: {
    marginVertical: 24,
  },
  ticketCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    ...shadows.subtle,
  },
  ticketTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  badgeLive: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF0F5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginRight: 6,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  addrText: {
    maxWidth: '55%',
  },
  ticketDivider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 10,
  },
  transitionHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF5F8',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#FFD6E5',
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginRight: 8,
  },
});
