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
import { StatusBar } from 'expo-status-bar';
import { colors, typography, shadows } from '../theme';
import { animeEasings, easings } from '../theme/motion';
import { AppText, AppIcon, LoadingIndicator } from '../components';
import useCartStore from '../store/useCartStore';
import useCustomerStore from '../store/useCustomerStore';
import orderRepository from '../repositories/orderRepository';

export default function PaymentSuccessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const isMobile = width <= 480;

  const { customer, selectedAddress, selectedLocation, assignedKitchen } = useCustomerStore();
  const {
    items,
    appliedCoupon,
    getSubtotal,
    getDiscountAmount,
    getDeliveryFee,
    getTaxes,
    getPackagingFee,
    getGrandTotal,
    clearCart,
  } = useCartStore();

  const [order, setOrder] = useState(null);
  const [creatingOrder, setCreatingOrder] = useState(true);

  // Smooth entrance animations with increased, luxurious timing
  const scaleAnim = useRef(new Animated.Value(0.25)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(35)).current;
  const pulseRingAnim = useRef(new Animated.Value(1)).current;

  const transactionId = params.transactionId || 'txn_macra_' + Date.now();
  const paymentMethod = params.method || 'UPI';
  const amount = params.amount || '0';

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

    placeOrderSafely();

    return () => pulseLoop.stop();
  }, []);

  const placeOrderSafely = async () => {
    try {
      setCreatingOrder(true);

      const formattedAddress =
        selectedAddress?.formattedAddress ||
        selectedAddress?.addressLine ||
        selectedLocation?.addressLine ||
        'Madhapur, Hyderabad';

      const itemSnapshots = items.map((i) => ({
        id: i.id,
        cartItemId: i.cartItemId,
        name: i.product.name,
        quantity: i.quantity,
        unitPrice: i.unitPrice != null ? i.unitPrice : i.product.price,
        customizations: i.customizations || [],
      }));

      const orderPayload = {
        transactionId,
        kitchenId: assignedKitchen?.id || 'kitchen_hyd_01',
        kitchenName: assignedKitchen?.name || 'Macra Kitchen #1 (Madhapur Hub)',
        customerName: customer?.name || 'Macra Customer',
        customerPhone: customer?.phone || '9876543210',
        deliveryAddress: formattedAddress,
        items: itemSnapshots,
        subtotal: getSubtotal(),
        discountAmount: getDiscountAmount(),
        appliedCoupon: appliedCoupon ? appliedCoupon.code : null,
        deliveryFee: getDeliveryFee(),
        packagingFee: getPackagingFee(),
        taxes: getTaxes(),
        totalAmount: parseFloat(amount) || getGrandTotal(),
        paymentMethod,
        paymentStatus: 'CAPTURED',
        estimatedDeliveryMinutes: assignedKitchen?.estimatedDeliveryMinutes || 25,
      };

      const res = await orderRepository.createOrder(orderPayload);
      if (res.success) {
        setOrder(res.order);
        clearCart();

        // Increased animation enjoyment timing before transitioning automatically to tracking (2.8 seconds)
        setTimeout(() => {
          router.replace({
            pathname: '/order-tracking',
            params: { orderId: res.order?.id },
          });
        }, 2800);
      }
    } finally {
      setCreatingOrder(false);
    }
  };

  return (
    <View style={styles.root}>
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
              Order confirmed
            </AppText>
            <AppText
              variant="body"
              color="#59675E"
              align="center"
              style={styles.subHeading}
            >
              Payment of ₹{amount} verified via {paymentMethod}. Your chef is firing up the kitchen!
            </AppText>

            {creatingOrder ? (
              <LoadingIndicator style={styles.loader} />
            ) : order ? (
              <View style={styles.ticketCard}>
                <View style={styles.ticketTopRow}>
                  <View style={styles.badgeLive}>
                    <View style={styles.greenDot} />
                    <AppText variant="tiny" weight="bold" color={colors.primary}>
                      Kitchen preparing ticket
                    </AppText>
                  </View>
                  <AppText variant="caption" weight="heavy" color={colors.primary}>
                    {order.id}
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
                    ~{order.estimatedDeliveryMinutes} mins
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
                    Transaction Ref:
                  </AppText>
                  <AppText variant="tiny" weight="bold" color="#59675E">
                    {order.transactionId}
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
    </View>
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
    fontSize: 28,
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
