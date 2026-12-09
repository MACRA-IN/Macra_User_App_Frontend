/**
 * Macra Food — Live Order Confirmation & Tracking Screen
 *
 * Updated Features:
 * - Removed "View receipt" button (retaining standard header back navigation)
 * - Added "Message" control for the rider alongside "Call", opening quick notes + custom text modal
 * - Interactive moving rider vehicle marker in map navigating along route road path
 * - Comprehensive Delivered State Rating System:
 *     1. Star rating for Food & Meals with dietary compliment chips
 *     2. Star rating for Delivery Partner (Rohan Kumar) with service compliment chips
 *     3. Custom message/review text box with submit confirmation
 * - Responsive 402px standard container with smooth animations
 * - ZERO emojis (100% Lucide vector icons)
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Linking,
  Platform,
  Alert,
  Modal,
  Animated,
  Easing,
  useWindowDimensions,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors, spacing, radius, shadows, typography } from '../theme';
import { animeEasings, animePulse } from '../theme/motion';
import { AppText, AppIcon, LoadingIndicator } from '../components';
import DesktopHeader from '../components/layout/DesktopHeader';
import orderRepository from '../repositories/orderRepository';
import orderService from '../services/api/orderService';
import ENV from '../config/env';
import useCustomerStore from '../store/useCustomerStore';

// 5 Stages matching Reference
export const LIVE_TRACKING_STAGES = [
  {
    key: 'CONFIRMED',
    label: 'Order Confirmed',
    subtext: 'Kitchen accepted your order ticket • ETA 25 mins',
    badge: 'Confirmed',
    etaMinutes: 25,
  },
  {
    key: 'COOKING',
    label: 'Assembling Healthy Bowl',
    subtext: 'Chef is portioning fresh clean ingredients & protein',
    badge: 'Cooking Live',
    etaMinutes: 20,
  },
  {
    key: 'PICKUP',
    label: 'Quality Checked & Packed',
    subtext: 'Hygiene seal verified • Packed in thermal insulated bag',
    badge: 'Hygiene Verified',
    etaMinutes: 15,
  },
  {
    key: 'OUT_FOR_DELIVERY',
    label: 'Rider En Route',
    subtext: 'Your delivery partner is en route with your fresh meal',
    badge: 'On The Way',
    etaMinutes: 11,
  },
  {
    key: 'DELIVERED',
    label: 'Delivered Fresh',
    subtext: 'Safely handed over at your doorstep',
    badge: 'Delivered',
    etaMinutes: 0,
  },
];

const MOCK_RIDER = {
  name: 'Rohan Kumar',
  role: 'Delivery partner · Bike',
  initials: 'RK',
  phone: '+91 98765 12345',
  rating: 4.9,
  deliveries: '1,240+',
};

const QUICK_MESSAGES = [
  'Please leave at door',
  'Ring the bell once',
  'Call upon arrival',
  'Do not blow horn',
  'Hand over to security',
];

const FOOD_COMPLIMENTS = [
  'Fresh & Hot',
  'Delicious Taste',
  'High Protein',
  'Perfect Macros',
  'Neatly Packed',
  'Generous Portion',
];

const getRatingSentiment = (rating) => {
  if (!rating || rating === 0) return 'Tap a star to rate your food (1-5)';
  switch (rating) {
    case 5:
      return '5.0 / 5 · Outstanding! Loved the taste & macros';
    case 4:
      return '4.0 / 5 · Very Good · Clean & wholesome';
    case 3:
      return '3.0 / 5 · Good · Met expectations';
    case 2:
      return '2.0 / 5 · Fair · Could be improved';
    case 1:
      return '1.0 / 5 · Poor · Needs attention';
    default:
      return '';
  }
};

const getRiderSentiment = (rating) => {
  if (!rating || rating === 0) return 'Tap a star to rate delivery partner (1-5)';
  switch (rating) {
    case 5:
      return '5.0 / 5 · Excellent! Fast, polite & on-time';
    case 4:
      return '4.0 / 5 · Great delivery service';
    case 3:
      return '3.0 / 5 · Delivery was fine';
    case 2:
      return '2.0 / 5 · Delayed or issues';
    case 1:
      return '1.0 / 5 · Poor delivery experience';
    default:
      return '';
  }
};

export default function OrderTrackingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const isMobileViewport = width <= 480;

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stageIndex, setStageIndex] = useState(3); // Default to 'Out for Delivery'

  // Messaging Modal State
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [riderMessage, setRiderMessage] = useState('');
  const [chat, setChat] = useState(null); // { open, rider, messages }
  const [chatError, setChatError] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const chatScrollRef = useRef(null);
  const [sentMessageToast, setSentMessageToast] = useState('');

  // Rating & Feedback State (Active upon stageIndex === 4 / Delivered)
  // By default empty stars (0) for both Food and Delivery partner
  const [foodRating, setFoodRating] = useState(0);
  const [riderRating, setRiderRating] = useState(0);
  const [selectedFoodTags, setSelectedFoodTags] = useState([]);
  const [reviewComment, setReviewComment] = useState('');
  const [foodSubmitted, setFoodSubmitted] = useState(false);
  const [riderSubmitted, setRiderSubmitted] = useState(false);

  // Live tracking from the server (/orders/:id/track): rider + delivery code
  const [tracking, setTracking] = useState(null);

  // Drawer & Dev Simulator State
  const [showOrderDrawer, setShowOrderDrawer] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [countdown, setCountdown] = useState(10);

  // Auto-advance Demo Timer (10 seconds per stage)
  useEffect(() => {
    if (!autoAdvance) return;
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setStageIndex((curr) => {
            const next = (curr + 1) % LIVE_TRACKING_STAGES.length;
            if (order?.id) {
              const stageKeys = ['CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'DELIVERED'];
              orderRepository.updateOrderStatus(order.id, stageKeys[next]);
            }
            return next;
          });
          return 10;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [autoAdvance, order?.id]);

  const handleRecenterMap = () => {
    Animated.sequence([
      Animated.timing(pulseAnim, { toValue: 1.5, duration: 200, useNativeDriver: false }),
      Animated.timing(pulseAnim, { toValue: 1.0, duration: 250, useNativeDriver: false }),
    ]).start();
  };
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  // Live Map Moving Object Loop Animation
  const mapMoveAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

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

  // Continuous movement loop for the rider in the map powered by Anime.js inOutCubic easing
  useEffect(() => {
    let loopAnimation;
    if (stageIndex === 3) {
      // Loop rider moving between kitchen and customer home with physical vehicle acceleration/deceleration
      loopAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(mapMoveAnim, {
            toValue: 1,
            duration: 6500,
            easing: animeEasings.inOutCubic,
            useNativeDriver: false,
          }),
          Animated.timing(mapMoveAnim, {
            toValue: 0,
            duration: 6500,
            easing: animeEasings.inOutCubic,
            useNativeDriver: false,
          }),
        ])
      );
      loopAnimation.start();
    } else if (stageIndex === 4) {
      mapMoveAnim.setValue(1); // Arrived at home
    } else {
      mapMoveAnim.setValue(0); // At kitchen
    }

    return () => {
      if (loopAnimation) loopAnimation.stop();
    };
  }, [stageIndex]);

  // Pulse animation for the vehicle radar powered by Anime.js inOutSine breathing
  useEffect(() => {
    const pulseLoop = animePulse(pulseAnim, { min: 1.0, max: 1.38, duration: 1600 });
    return () => {
      if (pulseLoop) pulseLoop.stop();
    };
  }, []);

  useEffect(() => {
    loadOrder();
  }, [params.orderId]);

  const loadOrder = async () => {
    try {
      setLoading(true);
      const res = await orderRepository.getOrderHistory();
      if (res.success && res.orders.length > 0) {
        const found = params.orderId
          ? res.orders.find((o) => o.id === params.orderId)
          : res.orders.find((o) => o.status !== 'DELIVERED') || res.orders[0];
        setOrder(found || res.orders[0]);

        if (found?.review) {
          setFoodRating(found.review.foodRating || 0);
          setRiderRating(found.review.riderRating || 0);
          setSelectedFoodTags(found.review.foodTags || []);
          setReviewComment(found.review.feedbackMessage || '');
          setFoodSubmitted(Boolean(found.review.foodSubmitted || (found.review.foodRating > 0)));
          setRiderSubmitted(Boolean(found.review.riderSubmitted || (found.review.riderRating > 0)));
        } else {
          setFoodRating(0);
          setRiderRating(0);
          setSelectedFoodTags([]);
          setReviewComment('');
          setFoodSubmitted(false);
          setRiderSubmitted(false);
        }

        if (found?.status) {
          syncStageFromStatus(found.status);
        }
        if (!ENV.useMocks && (found || res.orders[0])?.id) {
          refreshTracking((found || res.orders[0]).id);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const refreshTracking = async (id) => {
    try {
      const res = await orderService.trackOrder(id);
      if (res?.order) {
        setOrder((prev) => ({ ...(prev || {}), ...res.order, review: prev?.review }));
        syncStageFromStatus(res.order.status);
      }
      setTracking(res?.tracking || null);
    } catch {
      // keep the last known state; the next poll retries
    }
  };

  // Real-time: poll the tracking endpoint while the order is in progress.
  useEffect(() => {
    if (ENV.useMocks || !order?.id) return undefined;
    if (['DELIVERED', 'CANCELLED', 'REFUNDED'].includes(order.status)) return undefined;
    const timer = setInterval(() => refreshTracking(order.id), 10000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.id, order?.status]);

  const syncStageFromStatus = (status) => {
    switch (status) {
      case 'CONFIRMED':
      case 'ACCEPTED':
        setStageIndex(0);
        break;
      case 'COOKING':
      case 'PREPARING':
        setStageIndex(1);
        break;
      case 'READY_FOR_PICKUP':
      case 'PICKUP':
        setStageIndex(2);
        break;
      case 'OUT_FOR_DELIVERY':
        setStageIndex(3);
        break;
      case 'DELIVERED':
        setStageIndex(4);
        break;
      default:
        setStageIndex(3);
    }
  };

  const handleSimulateNextStage = async () => {
    const nextIdx = (stageIndex + 1) % LIVE_TRACKING_STAGES.length;
    setStageIndex(nextIdx);
    if (nextIdx !== 4) {
      setFoodSubmitted(false);
      setRiderSubmitted(false);
    }
    if (order?.id) {
      const stageKeys = ['CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'DELIVERED'];
      const newStatus = stageKeys[nextIdx];
      await orderRepository.updateOrderStatus(order.id, newStatus);
      setOrder((prev) => (prev ? { ...prev, status: newStatus } : prev));
    }
  };

  const handleCallRider = () => {
    if (!RIDER.phone) {
      Alert.alert('Delivery Partner', 'The rider contact is shown once a rider is assigned.');
      return;
    }
    const url = `tel:${RIDER.phone.replace(/\s+/g, '')}`;
    Linking.canOpenURL(url)
      .then((supported) => {
        if (supported) {
          Linking.openURL(url);
        } else {
          Alert.alert('Call Delivery Partner', `Dial ${RIDER.phone} directly.`);
        }
      })
      .catch(() => {
        Alert.alert('Delivery Partner Contact', `Phone: ${RIDER.phone}`);
      });
  };

  const handleSendMessageToRider = async () => {
    if (!riderMessage.trim() || sendingChat) return;
    const note = riderMessage.trim();
    if (ENV.useMocks) {
      setShowMessageModal(false);
      setSentMessageToast(`Message sent to ${RIDER.name}: "${note}"`);
      setRiderMessage('');
      setTimeout(() => setSentMessageToast(''), 4000);
      return;
    }
    try {
      setSendingChat(true);
      setChatError('');
      const res = await orderService.sendRiderMessage(order.id, note);
      if (res?.chat) setChat(res.chat);
      setRiderMessage('');
    } catch (error) {
      setChatError(error?.message || 'Message not sent. Please try again.');
    } finally {
      setSendingChat(false);
    }
  };

  // Live chat with the rider: load when the sheet opens, then refresh every 5 seconds.
  useEffect(() => {
    if (ENV.useMocks || !showMessageModal || !order?.id) return undefined;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await orderService.getRiderChat(order.id);
        if (!cancelled && res?.chat) {
          setChat(res.chat);
          setChatError('');
        }
      } catch (error) {
        if (!cancelled) setChatError(error?.message || 'Could not load messages.');
      }
    };
    load();
    const timer = setInterval(load, 5000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [showMessageModal, order?.id]);

  // Opened from a "message from your rider" notification.
  useEffect(() => {
    if (params.chat === '1' && order?.id && !ENV.useMocks) setShowMessageModal(true);
  }, [params.chat, order?.id]);

  const handleToggleFoodTag = (tag) => {
    if (selectedFoodTags.includes(tag)) {
      setSelectedFoodTags(selectedFoodTags.filter((t) => t !== tag));
    } else {
      setSelectedFoodTags([...selectedFoodTags, tag]);
    }
  };

  const handleSubmitFoodReview = async () => {
    if (foodRating === 0) {
      Alert.alert('Rating Required', 'Please tap on the stars to rate your food before submitting.');
      return;
    }

    if (order?.id) {
      const reviewPayload = {
        foodRating,
        foodTags: selectedFoodTags,
        feedbackMessage: reviewComment,
        foodSubmitted: true,
      };
      await orderRepository.submitOrderReview(order.id, reviewPayload);
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              review: {
                ...(prev.review || {}),
                ...reviewPayload,
                reviewedAt: new Date().toISOString(),
              },
            }
          : prev
      );
    }
    setFoodSubmitted(true);
    Alert.alert('Food Review Submitted!', `Thank you! You rated the food ${foodRating} stars.`);
  };

  const handleSubmitRiderReview = async () => {
    if (riderRating === 0) {
      Alert.alert('Rating Required', 'Please tap on the stars to rate your delivery partner before submitting.');
      return;
    }

    if (order?.id) {
      const reviewPayload = {
        riderRating,
        riderName: RIDER.name,
        riderSubmitted: true,
      };
      await orderRepository.submitOrderReview(order.id, reviewPayload);
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              review: {
                ...(prev.review || {}),
                ...reviewPayload,
                reviewedAt: new Date().toISOString(),
              },
            }
          : prev
      );
    }
    setRiderSubmitted(true);
    Alert.alert('Rider Rating Submitted!', `Thank you! You rated ${RIDER.name} ${riderRating} stars.`);
  };

  const handleHelpPress = () => {
    Alert.alert(
      'Order Help & Support',
      'Need assistance with your delivery?\n\nOur customer care team is available 24/7.',
      [
        { text: 'View FAQs', onPress: () => router.push('/support') },
        { text: 'Call Support', onPress: () => Linking.openURL('tel:1800123456') },
        { text: 'Close', style: 'cancel' },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <LoadingIndicator />
      </View>
    );
  }

  const currentStage = LIVE_TRACKING_STAGES[stageIndex];
  const isDelivered = stageIndex === 4;
  const orderId = order?.displayCode || order?.id || '';
  const totalAmount = order?.totalAmount != null ? Math.round(order.totalAmount) : 0;
  const paymentMethod = order?.paymentMethod || 'UPI';
  const deliveryAddress =
    order?.deliveryAddress || '';
  const etaMinutes = currentStage.etaMinutes;

  // Real mode: the server's delivery code (only while the order is with the rider).
  const deliveryOtp = ENV.useMocks
    ? order?.deliveryOtp ||
      String(
        Math.abs(String(orderId).split('').reduce((acc, c) => acc * 31 + c.charCodeAt(0), 7)) % 9000 + 1000
      )
    : tracking?.deliveryCode || null;

  const RIDER = ENV.useMocks
    ? { ...MOCK_RIDER, subtitle: `· ${MOCK_RIDER.deliveries} deliveries · ${MOCK_RIDER.role}` }
    : (() => {
        const name = tracking?.rider?.name || 'Delivery partner';
        const initials = name
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0].toUpperCase())
          .join('');
        return {
          name,
          initials: initials || 'DP',
          phone: tracking?.rider?.phone || '',
          rating: null,
          subtitle: tracking?.rider?.name ? 'Macra delivery partner' : 'Assigning a rider…',
        };
      })();

  const totalProtein =
    order?.items?.reduce(
      (sum, it) => sum + (it.protein || it.macros?.protein || 24) * (it.quantity || 1),
      0
    ) || 48;
  const totalCarbs =
    order?.items?.reduce(
      (sum, it) => sum + (it.carbs || it.macros?.carbs || 26) * (it.quantity || 1),
      0
    ) || 52;
  const totalCalories =
    order?.items?.reduce(
      (sum, it) => sum + (it.calories || it.macros?.calories || 245) * (it.quantity || 1),
      0
    ) || 490;
  const totalFats =
    order?.items?.reduce(
      (sum, it) => sum + (it.fats || it.macros?.fats || 7) * (it.quantity || 1),
      0
    ) || 14;

  // Interpolated animated coordinates for moving vehicle along route
  // Path segment: Kitchen at (left: 246, top: 24) -> turn at (left: 195, top: 24) -> vertical to (left: 195, top: 90) -> Home at (left: 70, top: 90)
  const riderLeft = mapMoveAnim.interpolate
    ? mapMoveAnim.interpolate({
        inputRange: [0, 0.35, 0.7, 1],
        outputRange: [246, 195, 195, 70],
      })
    : 195;

  const riderTop = mapMoveAnim.interpolate
    ? mapMoveAnim.interpolate({
        inputRange: [0, 0.35, 0.7, 1],
        outputRange: [24, 24, 90, 90],
      })
    : 24;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" translucent={false} backgroundColor="#FFFFFF" />
      {!isMobileViewport && <DesktopHeader maxWidth={1280} />}

      <View
        style={[
          styles.viewportContainer,
          isMobileViewport ? styles.mobileFrame : styles.desktopFrame,
        ]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Top Bar Navigation with Functional Back Button */}
          <View style={styles.headerBar}>
            <Pressable
              onPress={() => {
                try {
                  if (router.canGoBack()) router.back();
                  else router.push('/orders');
                } catch (e) {
                  router.push('/orders');
                }
              }}
              style={({ pressed }) => [
                styles.backButton,
                pressed && { opacity: 0.7 },
              ]}
              hitSlop={12}
              accessibilityLabel="Back to Orders"
            >
              <AppIcon name="arrow-left" size={20} color={colors.primary} />
            </Pressable>

            <AppText
              variant="h3"
              weight="heavy"
              color={colors.primary}
              style={styles.headerTitle}
            >
              Live Order Tracking
            </AppText>

            {/* Link to order list */}
            <Pressable
              onPress={() => router.push('/orders')}
              hitSlop={8}
              style={styles.allOrdersBtn}
              accessibilityLabel="View all past orders"
            >
              <AppText variant="caption" weight="bold" color={colors.primary}>
                All Orders
              </AppText>
            </Pressable>
          </View>

          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            {/* Notification Toast for Sent Rider Message */}
            {sentMessageToast ? (
              <View style={styles.toastBanner}>
                <AppIcon name="check-circle" size={16} color={colors.primary} />
                <AppText
                  variant="caption"
                  weight="bold"
                  color={colors.primary}
                  style={{ marginLeft: 8, flex: 1 }}
                >
                  {sentMessageToast}
                </AppText>
              </View>
            ) : null}

            {/* Big Headline Section */}
            <View style={styles.headlineSection}>
              <AppText
                variant="h1"
                weight="heavy"
                color={colors.primary}
                style={styles.stageTitle}
              >
                {currentStage.label}
              </AppText>
              <AppText
                variant="bodySmall"
                color="#59675E"
                style={styles.orderMetaSubtitle}
              >
                Order #{orderId} · ₹{totalAmount} {paymentMethod} · Payment verified
              </AppText>
            </View>

            {/* Card 1: Functional Interactive Map with Moving Vehicle */}
            <View style={styles.cardContainer}>
              <View style={styles.routeHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <AppText variant="body" weight="heavy" color="#183029">
                    Delivery route
                  </AppText>
                  {!isDelivered && (
                    <View style={styles.liveTagBadge}>
                      <View style={styles.liveTagDot} />
                      <AppText variant="tiny" weight="bold" color={colors.primary}>
                        Live GPS
                      </AppText>
                    </View>
                  )}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={styles.etaPillBadge}>
                    <AppIcon name="clock" size={11} color="#FFFFFF" />
                    <AppText variant="tiny" weight="bold" color="#FFFFFF" style={{ marginLeft: 3 }}>
                      {etaMinutes > 0 ? `ETA ${etaMinutes} min` : 'Delivered'}
                    </AppText>
                  </View>
                  <Pressable
                    onPress={handleRecenterMap}
                    style={styles.recenterMiniBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Recenter map"
                  >
                    <AppIcon name="navigation" size={12} color={colors.primary} />
                  </Pressable>
                </View>
              </View>

              {/* Stylized Street Grid Canvas with Animated Moving Bike */}
              <View style={styles.mapCanvas}>
                {/* Horizontal grid street lines */}
                <View style={[styles.gridHLine, { top: 32 }]} />
                <View style={[styles.gridHLine, { top: 72 }]} />
                <View style={[styles.gridHLine, { top: 112 }]} />

                {/* Vertical grid street lines */}
                <View style={[styles.gridVLine, { left: 45 }]} />
                <View style={[styles.gridVLine, { left: 115 }]} />
                <View style={[styles.gridVLine, { left: 195 }]} />
                <View style={[styles.gridVLine, { left: 260 }]} />

                {/* Forest Green Route Path */}
                {/* Segment 1: Bottom horizontal */}
                <View style={styles.routeSegHBottom} />
                {/* Segment 2: Vertical rise */}
                <View style={styles.routeSegV} />
                {/* Segment 3: Top horizontal */}
                <View style={styles.routeSegHTop} />

                {/* Home Destination Pin at bottom-left */}
                <View style={styles.homePin}>
                  <AppIcon name="home" size={14} color={colors.primary} />
                </View>

                {/* Kitchen Origin Pin at top-right */}
                <View style={styles.kitchenPin}>
                  <AppIcon name="utensils" size={12} color="#59675E" />
                </View>

                {/* Animated Moving Rider Vehicle Object */}
                <Animated.View
                  style={[
                    styles.movingRiderPin,
                    {
                      left: riderLeft,
                      top: riderTop,
                    },
                  ]}
                >
                  {/* Outer Pulsing Radar Wave */}
                  {!isDelivered && (
                    <Animated.View
                      style={[
                        styles.radarPulse,
                        {
                          transform: [{ scale: pulseAnim }],
                        },
                      ]}
                    />
                  )}
                  <View style={styles.riderPinCircle}>
                    <AppIcon
                      name={isDelivered ? 'check' : 'truck'}
                      size={15}
                      color={colors.primary}
                    />
                  </View>
                </Animated.View>
              </View>

              {/* Distance & Address Info */}
              <View style={styles.routeDetails}>
                <AppText
                  variant="body"
                  weight="heavy"
                  color="#183029"
                  style={styles.distanceText}
                >
                  {etaMinutes > 0
                    ? `1.2 km away · About ${etaMinutes} min to your door`
                    : 'Order delivered safely at your door'}
                </AppText>
                <AppText
                  variant="caption"
                  color="#59675E"
                  style={styles.addressText}
                  numberOfLines={2}
                >
                  {deliveryAddress}
                </AppText>
              </View>
            </View>

            {/* Card 2: Rider Details with First Row Name & Second Row Actions */}
            {stageIndex >= 3 && (
              <View style={[styles.cardContainer, styles.riderCard]}>
                {/* First Row: Delivery Person Avatar & Name Details */}
                <View style={styles.riderFirstRow}>
                  <View style={styles.riderAvatar}>
                    <AppText variant="body" weight="heavy" color={colors.primary}>
                      {RIDER.initials}
                    </AppText>
                  </View>

                  <View style={styles.riderTextGroup}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <AppText variant="body" weight="heavy" color="#183029">
                        {RIDER.name}
                      </AppText>
                      <View style={styles.riderVerifiedPill}>
                        <AppIcon name="check" size={10} color="#FFFFFF" />
                        <AppText variant="tiny" weight="bold" color="#FFFFFF" style={{ marginLeft: 3 }}>
                          Verified
                        </AppText>
                      </View>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                      {RIDER.rating ? (
                        <>
                          <AppIcon name="star" size={12} color="#F59E0B" fill="#FFB800" />
                          <AppText variant="caption" weight="heavy" color="#183029" style={{ marginLeft: 4 }}>
                            {RIDER.rating}
                          </AppText>
                        </>
                      ) : null}
                      <AppText variant="tiny" color="#59675E" style={{ marginLeft: 4 }}>
                        {RIDER.subtitle}
                      </AppText>
                    </View>
                  </View>
                </View>

                {/* Delivery OTP Box for Doorstep Handover */}
                {!isDelivered && deliveryOtp && (
                  <View style={styles.deliveryOtpContainer}>
                    <View style={styles.otpHeaderRow}>
                      <AppIcon name="lock" size={12} color={colors.primary} />
                      <AppText variant="tiny" weight="heavy" color={colors.primary} style={{ marginLeft: 5, letterSpacing: 0.5 }}>
                        DELIVERY OTP
                      </AppText>
                    </View>
                    <View style={styles.otpValueRow}>
                      <AppText variant="h1" weight="heavy" color="#183029" style={styles.otpNumberText}>
                        {deliveryOtp}
                      </AppText>
                      <AppText variant="caption" color="#59675E" style={styles.otpExplainerText}>
                        Share this 4-digit code with {RIDER.name} at your door to verify delivery.
                      </AppText>
                    </View>
                  </View>
                )}

                {/* Second Row: Message and Call Options side by side */}
                <View style={styles.riderSecondRow}>
                  <Pressable
                    onPress={() => {
                      if (!ENV.useMocks && !tracking?.rider?.name) {
                        Alert.alert('Rider not assigned yet', 'You can message your delivery partner once one is assigned to your order.');
                        return;
                      }
                      setShowMessageModal(true);
                    }}
                    style={({ pressed }) => [
                      styles.riderActionBtnHalf,
                      pressed && { opacity: 0.75 },
                    ]}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Message delivery partner"
                  >
                    <AppIcon name="message-square" size={15} color={colors.primary} />
                    <AppText
                      variant="bodySmall"
                      weight="heavy"
                      color={colors.primary}
                      style={{ marginLeft: 6 }}
                    >
                      Message
                    </AppText>
                  </Pressable>

                  <Pressable
                    onPress={handleCallRider}
                    style={({ pressed }) => [
                      styles.riderActionBtnHalf,
                      pressed && { opacity: 0.75 },
                    ]}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Call delivery partner"
                  >
                    <AppIcon name="phone" size={15} color={colors.primary} />
                    <AppText
                      variant="bodySmall"
                      weight="heavy"
                      color={colors.primary}
                      style={{ marginLeft: 6 }}
                    >
                      Call
                    </AppText>
                  </Pressable>
                </View>
              </View>
            )}

            {/* Card 3: Soft Green Order Progress Card */}
            <View style={styles.progressCard}>
              <View style={styles.progressHeaderRow}>
                <AppText variant="body" weight="heavy" color="#183029">
                  Order progress
                </AppText>
                <AppText variant="bodySmall" color="#59675E">
                  {isDelivered ? 'Completed' : 'In progress'}
                </AppText>
              </View>

              {/* Vertical Timeline Stages */}
              <View style={styles.timelineList}>
                {LIVE_TRACKING_STAGES.map((stg, idx) => {
                  const isCompleted = stageIndex > idx;
                  const isActive = stageIndex === idx;
                  const isLast = idx === LIVE_TRACKING_STAGES.length - 1;

                  return (
                    <View key={stg.key} style={styles.timelineItemRow}>
                      <View style={styles.timelineIndicatorCol}>
                        {isCompleted ? (
                          <View style={styles.completedCircle}>
                            <AppIcon name="check" size={11} color="#FFFFFF" />
                          </View>
                        ) : isActive ? (
                          <View style={styles.activeOuterCircle}>
                            <View style={styles.activeInnerDot} />
                          </View>
                        ) : (
                          <View style={styles.pendingCircle} />
                        )}

                        {!isLast && (
                          <View
                            style={[
                              styles.timelineDashLine,
                              isCompleted && styles.timelineDashLineCompleted,
                            ]}
                          />
                        )}
                      </View>

                      <View style={styles.timelineTextWrap}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                          <AppText
                            variant="body"
                            weight={isActive || isCompleted ? 'heavy' : 'medium'}
                            color={isActive || isCompleted ? '#183029' : '#8A978E'}
                            style={styles.stageLabel}
                          >
                            {stg.label}
                          </AppText>
                          {isActive && (
                            <View style={styles.stageActiveTag}>
                              <AppText variant="tiny" weight="bold" color={colors.primary}>
                                {stg.badge || 'Current'}
                              </AppText>
                            </View>
                          )}
                        </View>
                        {isActive && (
                          <View style={{ marginTop: 4 }}>
                            <AppText
                              variant="caption"
                              color="#59675E"
                              style={styles.activeSubtext}
                            >
                              {stg.subtext}
                            </AppText>

                            {/* Stage 1: Assembling Bowl — Macro Breakdown Summary */}
                            {idx === 1 && (
                              <View style={styles.stageMacroBadgeRow}>
                                <View style={styles.stageMacroChip}>
                                  <AppText variant="tiny" weight="bold" color={colors.primary}>
                                    Protein: {totalProtein}g
                                  </AppText>
                                </View>
                                <View style={[styles.stageMacroChip, { backgroundColor: '#F0FDF4' }]}>
                                  <AppText variant="tiny" weight="bold" color={colors.forestGreen}>
                                    Carbs: {totalCarbs}g
                                  </AppText>
                                </View>
                                <View style={[styles.stageMacroChip, { backgroundColor: '#FFFBEB' }]}>
                                  <AppText variant="tiny" weight="bold" color="#B45309">
                                    {totalCalories} kcal
                                  </AppText>
                                </View>
                              </View>
                            )}

                            {/* Stage 2: Quality Checked & Packed — Hygiene Seal */}
                            {idx === 2 && (
                              <View style={styles.stageHygieneRow}>
                                <AppIcon name="shield" size={13} color={colors.forestGreen} />
                                <AppText variant="tiny" weight="bold" color={colors.forestGreen} style={{ marginLeft: 5 }}>
                                  Tamper-proof safety seal verified • Kitchen Grade A+
                                </AppText>
                              </View>
                            )}
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* Dev Simulation Stepper */}
              {__DEV__ && ENV.useMocks && (
                <View style={styles.devSimulatorCard}>
                  <View style={styles.devHeaderRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <AppIcon name="settings" size={12} color={colors.primary} />
                      <AppText variant="tiny" weight="heavy" color={colors.primary}>
                        [DEV SIMULATOR] STAGE {stageIndex + 1}/5
                      </AppText>
                    </View>
                    {autoAdvance && (
                      <View style={styles.autoAdvanceBadge}>
                        <AppText variant="tiny" weight="bold" color="#B45309">
                          Auto: {countdown}s
                        </AppText>
                      </View>
                    )}
                  </View>

                  <View style={styles.devButtonsRow}>
                    <Pressable
                      onPress={() => setStageIndex((p) => Math.max(0, p - 1))}
                      style={styles.devMiniBtn}
                      disabled={stageIndex === 0}
                      accessibilityLabel="Previous stage"
                    >
                      <AppText variant="tiny" weight="bold" color={stageIndex === 0 ? '#94A3B8' : colors.primary}>
                        Prev
                      </AppText>
                    </Pressable>

                    <Pressable
                      onPress={handleSimulateNextStage}
                      style={[styles.devMiniBtn, styles.devPrimaryBtn]}
                      accessibilityLabel="Next stage"
                    >
                      <AppText variant="tiny" weight="bold" color="#FFFFFF">
                        Next Stage
                      </AppText>
                    </Pressable>

                    <Pressable
                      onPress={() => setAutoAdvance(!autoAdvance)}
                      style={[styles.devMiniBtn, autoAdvance && styles.devActiveToggle]}
                      accessibilityLabel="Toggle auto advance demo"
                    >
                      <AppText variant="tiny" weight="bold" color={autoAdvance ? '#B45309' : '#475569'}>
                        {autoAdvance ? 'Pause Auto' : 'Auto 10s'}
                      </AppText>
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        setStageIndex(0);
                        setAutoAdvance(false);
                        setCountdown(10);
                      }}
                      style={styles.devMiniBtn}
                      accessibilityLabel="Reset stages"
                    >
                      <AppText variant="tiny" weight="bold" color="#EF4444">
                        Reset
                      </AppText>
                    </Pressable>
                  </View>
                </View>
              )}
            </View>

            {/* Expandable Order Summary & Macro Breakdown Drawer */}
            <View style={styles.summaryCard}>
              <Pressable
                onPress={() => setShowOrderDrawer(!showOrderDrawer)}
                style={styles.summaryHeaderRow}
                accessibilityRole="button"
                accessibilityLabel="Toggle order summary and macros"
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <View style={styles.summaryIconBox}>
                    <AppIcon name="shopping-bag" size={16} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText variant="body" weight="heavy" color="#183029">
                      Order Summary & Macros
                    </AppText>
                    <AppText variant="caption" color="#59675E">
                      {order?.items?.length || 1} item{order?.items?.length === 1 ? '' : 's'} • ₹{totalAmount} • {totalCalories} kcal
                    </AppText>
                  </View>
                </View>
                <AppIcon name={showOrderDrawer ? 'chevron-up' : 'chevron-down'} size={18} color="#59675E" />
              </Pressable>

              {showOrderDrawer && (
                <View style={styles.summaryContentBody}>
                  {/* Macro Grid Cards */}
                  <View style={styles.macroGridRow}>
                    <View style={styles.macroGridCard}>
                      <AppText variant="tiny" weight="bold" color="#64748B">PROTEIN</AppText>
                      <AppText variant="body" weight="heavy" color={colors.primary}>{totalProtein}g</AppText>
                    </View>
                    <View style={styles.macroGridCard}>
                      <AppText variant="tiny" weight="bold" color="#64748B">CARBS</AppText>
                      <AppText variant="body" weight="heavy" color={colors.forestGreen}>{totalCarbs}g</AppText>
                    </View>
                    <View style={styles.macroGridCard}>
                      <AppText variant="tiny" weight="bold" color="#64748B">CALORIES</AppText>
                      <AppText variant="body" weight="heavy" color="#B45309">{totalCalories} kcal</AppText>
                    </View>
                    <View style={styles.macroGridCard}>
                      <AppText variant="tiny" weight="bold" color="#64748B">FATS</AppText>
                      <AppText variant="body" weight="heavy" color="#6B7280">{totalFats}g</AppText>
                    </View>
                  </View>

                  {/* Items List */}
                  <View style={styles.itemsListWrap}>
                    {(order?.items || [
                      { name: 'Grilled Herb Tofu & Quinoa Bowl', quantity: 1, price: 349 },
                    ]).map((it, idx) => (
                      <View key={idx} style={styles.summaryItemRow}>
                        <View style={{ flex: 1 }}>
                          <AppText variant="bodySmall" weight="bold" color="#183029">
                            {it.quantity || 1} × {it.name}
                          </AppText>
                          <AppText variant="tiny" color="#64748B">
                            Clean nutrition • High protein
                          </AppText>
                        </View>
                        <AppText variant="bodySmall" weight="heavy" color="#183029">
                          ₹{(it.price || 349) * (it.quantity || 1)}
                        </AppText>
                      </View>
                    ))}
                  </View>

                  {/* Bill Details */}
                  <View style={styles.billDivider} />
                  <View style={styles.billLineRow}>
                    <AppText variant="caption" color="#59675E">Item Subtotal</AppText>
                    <AppText variant="caption" weight="bold" color="#183029">₹{order?.subtotal || totalAmount - 53}</AppText>
                  </View>
                  <View style={styles.billLineRow}>
                    <AppText variant="caption" color="#59675E">Delivery Partner Fee</AppText>
                    <AppText variant="caption" weight="bold" color="#183029">₹{order?.deliveryFee ?? 29}</AppText>
                  </View>
                  <View style={styles.billLineRow}>
                    <AppText variant="caption" color="#59675E">Packaging & Hygiene Seal</AppText>
                    <AppText variant="caption" weight="bold" color="#183029">₹{order?.packagingFee ?? 15}</AppText>
                  </View>
                  <View style={styles.billLineRow}>
                    <AppText variant="caption" color="#59675E">Taxes & GST (5%)</AppText>
                    <AppText variant="caption" weight="bold" color="#183029">₹{order?.taxes ?? 9}</AppText>
                  </View>
                  <View style={[styles.billLineRow, styles.billGrandTotalRow]}>
                    <AppText variant="bodySmall" weight="heavy" color="#183029">Total Paid</AppText>
                    <AppText variant="bodySmall" weight="heavy" color={colors.primary}>₹{totalAmount}</AppText>
                  </View>

                  {/* Delivery Spot */}
                  <View style={styles.addressBox}>
                    <AppIcon name="map-pin" size={14} color={colors.primary} />
                    <View style={{ marginLeft: 8, flex: 1 }}>
                      <AppText variant="tiny" weight="heavy" color="#183029">DELIVERY SPOT</AppText>
                      <AppText variant="caption" color="#59675E" numberOfLines={2}>{deliveryAddress}</AppText>
                    </View>
                  </View>

                  {/* Payment Method */}
                  <View style={styles.paymentMethodRow}>
                    <AppIcon name="check-circle" size={13} color={colors.forestGreen} />
                    <AppText variant="tiny" weight="bold" color={colors.forestGreen} style={{ marginLeft: 6 }}>
                      Payment Method: Prepaid Online ({paymentMethod}) • Captured
                    </AppText>
                  </View>

                  {/* Support CTA */}
                  <Pressable
                    onPress={() => router.push({ pathname: '/support-ticket', params: { orderId } })}
                    style={styles.drawerSupportBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Need help with this order"
                  >
                    <AppIcon name="help-circle" size={14} color={colors.primary} />
                    <AppText variant="caption" weight="bold" color={colors.primary} style={{ marginLeft: 6 }}>
                      Need help with this order?
                    </AppText>
                  </Pressable>
                </View>
              )}
            </View>

            {/* Card 4: Delivered State — Comprehensive Rating of Food & Driver with Message Box */}
            {isDelivered && (
              <View style={styles.ratingCard}>
                <View style={styles.deliveredHeaderRow}>
                  <View style={styles.deliveredCheckBadge}>
                    <AppIcon name="check" size={16} color="#FFFFFF" />
                  </View>
                  <View style={{ marginLeft: 10, flex: 1 }}>
                    <AppText variant="h3" weight="heavy" color={colors.primary}>
                      Meal delivered
                    </AppText>
                    <AppText variant="caption" color="#59675E">
                      Rate your food & delivery partner experience
                    </AppText>
                  </View>
                </View>

                {/* Re-order shortcut */}
                <Pressable
                  onPress={() => router.push('/catalogue')}
                  style={({ pressed }) => [
                    styles.reorderCtaBtn,
                    pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Order Again"
                >
                  <AppIcon name="refresh" size={16} color="#FFFFFF" />
                  <AppText variant="body" weight="heavy" color="#FFFFFF" style={{ marginLeft: 8 }}>
                    Order Again • Repeat Healthy Meal
                  </AppText>
                </Pressable>

                <View style={styles.ratingDivider} />

                {/* Section A: Food & Meal Rating */}
                <View style={styles.ratingSection}>
                  <View style={styles.ratingSectionTitleRow}>
                    <View style={styles.sectionIconBadgeFood}>
                      <AppIcon name="utensils" size={15} color="#E07945" />
                    </View>
                    <View style={{ marginLeft: 10, flex: 1 }}>
                      <AppText variant="body" weight="heavy" color="#1E293B">
                        Rate Food & Meals
                      </AppText>
                      <AppText variant="tiny" color="#64748B">
                        Taste, freshness, packaging & macro precision
                      </AppText>
                    </View>
                  </View>

                  {!foodSubmitted ? (
                    <>
                      {/* Ordered dishes list preview */}
                      {order?.items && order.items.length > 0 && (
                        <View style={styles.reviewItemsBox}>
                          <AppText variant="tiny" weight="bold" color="#64748B" style={{ marginBottom: 6 }}>
                            Items ordered:
                          </AppText>
                          <View style={styles.reviewItemsWrap}>
                            {order.items.map((item, i) => (
                              <View key={i} style={styles.reviewItemChip}>
                                <AppIcon name="utensils" size={11} color={colors.primary} />
                                <AppText variant="tiny" weight="heavy" color="#1E293B" style={{ marginLeft: 4 }}>
                                  {item.name} {item.quantity > 1 ? `× ${item.quantity}` : ''}
                                </AppText>
                              </View>
                            ))}
                          </View>
                        </View>
                      )}

                      {/* 5 Food Stars with Amber Gold fill */}
                      <View style={styles.starsRow}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Pressable
                            key={star}
                            onPress={() => setFoodRating(star)}
                            style={styles.starTouch}
                            hitSlop={6}
                          >
                            <AppIcon
                              name="star"
                              size={32}
                              color={star <= foodRating ? '#F59E0B' : '#E2E8F0'}
                              fill={star <= foodRating ? '#FFB800' : 'none'}
                            />
                          </Pressable>
                        ))}
                      </View>

                      {/* Dynamic Sentiment Badge */}
                      <View style={styles.sentimentBadge}>
                        <AppIcon name="star" size={13} color="#D97706" fill={foodRating > 0 ? '#F59E0B' : 'none'} />
                        <AppText variant="caption" weight="heavy" color="#B45309" style={{ marginLeft: 6 }}>
                          {getRatingSentiment(foodRating)}
                        </AppText>
                      </View>

                      {/* Food Compliment Tags */}
                      <AppText variant="tiny" weight="bold" color="#64748B" style={{ marginTop: 12, marginBottom: 8 }}>
                        What did you like about the food?
                      </AppText>
                      <View style={styles.tagsWrap}>
                        {FOOD_COMPLIMENTS.map((tag) => {
                          const isSelected = selectedFoodTags.includes(tag);
                          return (
                            <Pressable
                              key={tag}
                              onPress={() => handleToggleFoodTag(tag)}
                              style={[
                                styles.complimentTag,
                                isSelected && styles.complimentTagActive,
                              ]}
                            >
                              <AppText
                                variant="caption"
                                weight={isSelected ? 'heavy' : 'medium'}
                                color={isSelected ? '#FFFFFF' : '#334155'}
                              >
                                {tag}
                              </AppText>
                            </Pressable>
                          );
                        })}
                      </View>

                      {/* Food Review Type Message Box */}
                      <View style={{ marginTop: 14 }}>
                        <View style={styles.messageHeaderRow}>
                          <AppIcon name="message-square" size={14} color="#475569" />
                          <AppText variant="caption" weight="heavy" color="#475569" style={{ marginLeft: 6 }}>
                            Your food review
                          </AppText>
                        </View>
                        <TextInput
                          value={reviewComment}
                          onChangeText={setReviewComment}
                          placeholder="Type your review for the food (taste, freshness, seasoning, macros, portions)..."
                          placeholderTextColor="#94A3B8"
                          multiline
                          numberOfLines={3}
                          maxLength={300}
                          style={styles.reviewCommentInput}
                        />
                        <View style={styles.charCountRow}>
                          <AppText variant="tiny" color="#94A3B8">
                            {reviewComment.length}/300 characters
                          </AppText>
                        </View>
                      </View>

                      {/* Submit Food Review Button */}
                      <Pressable
                        onPress={handleSubmitFoodReview}
                        style={({ pressed }) => [
                          styles.submitReviewBtn,
                          pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
                        ]}
                      >
                        <AppIcon name="star" size={18} color="#FFFFFF" fill="#FFFFFF" style={{ marginRight: 8 }} />
                        <AppText variant="body" weight="heavy" color="#FFFFFF">
                          Submit Food Review
                        </AppText>
                      </Pressable>
                    </>
                  ) : (
                    <View style={styles.submittedCardSection}>
                      <View style={styles.submittedHeaderRow}>
                        <View style={styles.submittedMiniBadge}>
                          <AppIcon name="check" size={14} color="#FFFFFF" strokeWidth={3} />
                        </View>
                        <View style={{ marginLeft: 8, flex: 1 }}>
                          <AppText variant="bodySmall" weight="heavy" color="#10B981">
                            Food Review Submitted
                          </AppText>
                          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                            <AppIcon name="star" size={14} color="#F59E0B" fill="#FFB800" />
                            <AppText variant="caption" weight="heavy" color="#1E293B" style={{ marginLeft: 4 }}>
                              {foodRating}.0 / 5.0 Rating
                            </AppText>
                          </View>
                        </View>

                        <Pressable
                          onPress={() => setFoodSubmitted(false)}
                          style={styles.miniEditBtn}
                          hitSlop={6}
                        >
                          <AppIcon name="edit" size={12} color={colors.primary} />
                          <AppText variant="tiny" weight="heavy" color={colors.primary} style={{ marginLeft: 4 }}>
                            Edit
                          </AppText>
                        </Pressable>
                      </View>

                      {selectedFoodTags.length > 0 && (
                        <View style={styles.submittedTagsWrap}>
                          {selectedFoodTags.map((tag) => (
                            <View key={tag} style={styles.submittedTagBadgeFood}>
                              <AppText variant="tiny" weight="bold" color="#E07945">
                                {tag}
                              </AppText>
                            </View>
                          ))}
                        </View>
                      )}

                      {reviewComment.trim().length > 0 && (
                        <View style={styles.submittedCommentBox}>
                          <AppIcon name="message-square" size={13} color="#64748B" style={{ marginTop: 2 }} />
                          <AppText variant="caption" color="#334155" style={{ marginLeft: 6, flex: 1, fontStyle: 'italic' }}>
                            "{reviewComment.trim()}"
                          </AppText>
                        </View>
                      )}
                    </View>
                  )}
                </View>

                <View style={styles.ratingDivider} />

                {/* Section B: Delivery Partner Rating (Stars only, no suggestions) */}
                <View style={styles.ratingSection}>
                  <View style={styles.riderReviewHeader}>
                    <View style={styles.riderAvatarReview}>
                      <AppText variant="bodySmall" weight="heavy" color="#FFFFFF">
                        RK
                      </AppText>
                    </View>
                    <View style={{ marginLeft: 10, flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <AppText variant="body" weight="heavy" color="#1E293B">
                          {RIDER.name}
                        </AppText>
                        <View style={styles.verifiedPartnerBadge}>
                          <AppIcon name="check-circle" size={10} color="#FFFFFF" strokeWidth={3} />
                          <AppText variant="tiny" weight="heavy" color="#FFFFFF" style={{ marginLeft: 3, fontSize: 10 }}>
                            Verified
                          </AppText>
                        </View>
                      </View>
                      <AppText variant="tiny" color="#64748B">
                        Delivery Partner · Safe bike delivery
                      </AppText>
                    </View>
                  </View>

                  {!riderSubmitted ? (
                    <>
                      {/* 5 Rider Stars (Default empty) */}
                      <View style={styles.starsRow}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Pressable
                            key={star}
                            onPress={() => setRiderRating(star)}
                            style={styles.starTouch}
                            hitSlop={6}
                          >
                            <AppIcon
                              name="star"
                              size={32}
                              color={star <= riderRating ? '#F59E0B' : '#E2E8F0'}
                              fill={star <= riderRating ? '#FFB800' : 'none'}
                            />
                          </Pressable>
                        ))}
                      </View>

                      {/* Dynamic Rider Sentiment Badge */}
                      <View style={styles.sentimentBadgeRider}>
                        <AppIcon name="truck" size={13} color="#059669" />
                        <AppText variant="caption" weight="heavy" color="#047857" style={{ marginLeft: 6 }}>
                          {getRiderSentiment(riderRating)}
                        </AppText>
                      </View>

                      {/* Submit Rider Review Button */}
                      <Pressable
                        onPress={handleSubmitRiderReview}
                        style={({ pressed }) => [
                          styles.submitReviewBtn,
                          pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
                        ]}
                      >
                        <AppIcon name="star" size={18} color="#FFFFFF" fill="#FFFFFF" style={{ marginRight: 8 }} />
                        <AppText variant="body" weight="heavy" color="#FFFFFF">
                          Submit Rider Review
                        </AppText>
                      </Pressable>
                    </>
                  ) : (
                    <View style={styles.submittedCardSection}>
                      <View style={styles.submittedHeaderRow}>
                        <View style={styles.submittedMiniBadge}>
                          <AppIcon name="check" size={14} color="#FFFFFF" strokeWidth={3} />
                        </View>
                        <View style={{ marginLeft: 8, flex: 1 }}>
                          <AppText variant="bodySmall" weight="heavy" color="#10B981">
                            Rider Rating Submitted
                          </AppText>
                          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                            <AppIcon name="star" size={14} color="#F59E0B" fill="#FFB800" />
                            <AppText variant="caption" weight="heavy" color="#1E293B" style={{ marginLeft: 4 }}>
                              {riderRating}.0 / 5.0 Rating
                            </AppText>
                          </View>
                        </View>

                        <Pressable
                          onPress={() => setRiderSubmitted(false)}
                          style={styles.miniEditBtn}
                          hitSlop={6}
                        >
                          <AppIcon name="edit" size={12} color={colors.primary} />
                          <AppText variant="tiny" weight="heavy" color={colors.primary} style={{ marginLeft: 4 }}>
                            Edit
                          </AppText>
                        </Pressable>
                      </View>

                      <AppText variant="caption" color="#64748B" style={{ marginTop: 6 }}>
                        Thank you for rating {RIDER.name}'s delivery service.
                      </AppText>
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* Bottom Support Link */}
            <View style={styles.bottomActions}>
              <Pressable
                onPress={handleHelpPress}
                style={styles.helpLinkRow}
                hitSlop={10}
              >
                <AppIcon name="help-circle" size={14} color="#59675E" />
                <AppText
                  variant="bodySmall"
                  color="#59675E"
                  style={{ marginLeft: 6 }}
                >
                  Get help with this order
                </AppText>
              </Pressable>
            </View>
          </Animated.View>
        </ScrollView>
      </View>

      {/* Message Modal for Delivery Partner */}
      <Modal
        visible={showMessageModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowMessageModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowMessageModal(false)}
          />
          <View style={styles.messageSheet}>
            <View style={styles.sheetHandle} />

            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={styles.riderMiniAvatar}>
                  <AppText variant="caption" weight="heavy" color={colors.primary}>
                    {RIDER.initials}
                  </AppText>
                </View>
                <View>
                  <AppText variant="body" weight="heavy" color={colors.primary}>
                    Message {RIDER.name}
                  </AppText>
                  <AppText variant="tiny" color="#59675E">
                    {RIDER.subtitle}
                  </AppText>
                </View>
              </View>
              <Pressable
                onPress={() => setShowMessageModal(false)}
                hitSlop={10}
                style={styles.closeBtn}
              >
                <AppIcon name="x" size={18} color={colors.primary} />
              </Pressable>
            </View>

            {/* Conversation (live mode) */}
            {!ENV.useMocks ? (
              <ScrollView
                ref={chatScrollRef}
                style={styles.chatThread}
                contentContainerStyle={{ paddingVertical: 8 }}
                onContentSizeChange={() => chatScrollRef.current?.scrollToEnd?.({ animated: true })}
              >
                {!chat ? (
                  <AppText variant="caption" color="#59675E">Loading messages…</AppText>
                ) : chat.messages.length === 0 ? (
                  <AppText variant="caption" color="#59675E">No messages yet. Say hello or share a landmark.</AppText>
                ) : (
                  chat.messages.map((m) => (
                    <View key={m.id} style={[styles.chatBubble, m.from === 'me' ? styles.chatBubbleMine : styles.chatBubbleTheirs]}>
                      <AppText variant="bodySmall" color={m.from === 'me' ? '#FFFFFF' : colors.primary}>
                        {m.text}
                      </AppText>
                      <AppText variant="tiny" color={m.from === 'me' ? '#E8F0EA' : '#59675E'} style={{ marginTop: 2 }}>
                        {new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}
                        {m.from === 'me' && m.status === 'read' ? ' · Seen' : ''}
                      </AppText>
                    </View>
                  ))
                )}
              </ScrollView>
            ) : null}
            {chatError ? (
              <AppText variant="caption" color="#B42318" style={{ marginTop: 6 }}>{chatError}</AppText>
            ) : null}
            {chat && chat.open === false ? (
              <AppText variant="caption" color="#59675E" style={{ marginTop: 6 }}>This delivery is finished, so the chat is closed.</AppText>
            ) : null}

            {/* Quick Presets */}
            <AppText variant="caption" weight="heavy" color="#59675E" style={{ marginTop: 14, marginBottom: 8 }}>
              QUICK INSTRUCTIONS FOR RIDER
            </AppText>
            <View style={styles.presetPillsRow}>
              {QUICK_MESSAGES.map((msg) => (
                <Pressable
                  key={msg}
                  onPress={() => setRiderMessage(msg)}
                  style={[
                    styles.presetPill,
                    riderMessage === msg && styles.presetPillActive,
                  ]}
                >
                  <AppText
                    variant="caption"
                    weight={riderMessage === msg ? 'heavy' : 'medium'}
                    color={riderMessage === msg ? '#FFFFFF' : colors.primary}
                  >
                    {msg}
                  </AppText>
                </Pressable>
              ))}
            </View>

            {/* Custom Message Input */}
            <TextInput
              value={riderMessage}
              onChangeText={setRiderMessage}
              placeholder={`Write a custom note or landmark for ${RIDER.name}...`}
              placeholderTextColor="#8A978E"
              multiline
              numberOfLines={3}
              style={styles.messageTextInput}
            />

            {/* Send Button */}
            <Pressable
              onPress={handleSendMessageToRider}
              disabled={!riderMessage.trim() || sendingChat || chat?.open === false}
              style={[
                styles.sendMessageBtn,
                (!riderMessage.trim() || sendingChat || chat?.open === false) && styles.sendMessageBtnDisabled,
              ]}
            >
              <AppIcon name="send" size={15} color="#FFFFFF" />
              <AppText variant="body" weight="heavy" color="#FFFFFF" style={{ marginLeft: 8 }}>
                {sendingChat ? 'Sending…' : 'Send to Rider'}
              </AppText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  chatThread: {
    maxHeight: 260,
    marginTop: 12,
    paddingHorizontal: 2,
  },
  chatBubble: {
    maxWidth: '80%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    marginVertical: 3,
  },
  chatBubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  chatBubbleTheirs: {
    alignSelf: 'flex-start',
    backgroundColor: '#EEF3EF',
    borderBottomLeftRadius: 4,
  },
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  viewportContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  mobileFrame: {
    width: '100%',
  },
  desktopFrame: {
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
    marginVertical: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    ...shadows.elevated,
  },
  allOrdersBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 43, 133, 0.08)',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 48 : 16,
    paddingBottom: 36,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backButton: {
    padding: 6,
    borderRadius: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: typography.headingFontFamily,
  },
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5F8',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#F2D6E3',
  },
  headlineSection: {
    marginBottom: 20,
  },
  stageTitle: {
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.6,
    fontFamily: typography.headingFontFamily,
    marginBottom: 6,
  },
  orderMetaSubtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    padding: 16,
    marginBottom: 16,
    ...shadows.subtle,
  },
  routeHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  liveTagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF0F5',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 6,
  },
  liveTagDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginRight: 4,
  },
  mapCanvas: {
    height: 144,
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    position: 'relative',
    overflow: 'hidden',
  },
  gridHLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#EBECEE',
  },
  gridVLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: '#EBECEE',
  },
  routeSegHBottom: {
    position: 'absolute',
    left: 88,
    bottom: 38,
    width: 110,
    height: 3.5,
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  routeSegV: {
    position: 'absolute',
    left: 195,
    bottom: 38,
    top: 38,
    width: 3.5,
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  routeSegHTop: {
    position: 'absolute',
    left: 195,
    top: 38,
    width: 60,
    height: 3.5,
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  homePin: {
    position: 'absolute',
    left: 70,
    bottom: 24,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.subtle,
  },
  kitchenPin: {
    position: 'absolute',
    left: 246,
    top: 24,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  movingRiderPin: {
    position: 'absolute',
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  riderPinCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.subtle,
  },
  radarPulse: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 43, 133, 0.15)',
  },
  routeDetails: {
    marginTop: 14,
  },
  distanceText: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: typography.headingFontFamily,
  },
  addressText: {
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 3,
  },
  riderCard: {
    padding: 16,
    marginBottom: 16,
  },
  riderFirstRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  riderAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFE8F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  riderTextGroup: {
    flex: 1,
  },
  riderVerifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  riderSecondRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  riderActionBtnHalf: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF5F8',
    borderRadius: 12,
    height: 44,
    borderWidth: 1,
    borderColor: '#F2D6E3',
  },
  progressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    padding: 16,
    marginBottom: 20,
    ...shadows.subtle,
  },
  progressHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  timelineList: {
    paddingLeft: 4,
  },
  timelineItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timelineIndicatorCol: {
    alignItems: 'center',
    width: 22,
    marginRight: 12,
  },
  completedCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeOuterCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeInnerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  pendingCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  timelineDashLine: {
    width: 2,
    height: 18,
    backgroundColor: '#E5E7EB',
    marginVertical: 2,
  },
  timelineDashLineCompleted: {
    backgroundColor: colors.primary,
  },
  timelineTextWrap: {
    flex: 1,
    paddingBottom: 10,
    justifyContent: 'center',
  },
  stageLabel: {
    fontSize: 14,
    lineHeight: 18,
  },
  activeSubtext: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  simulateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF5F8',
    borderWidth: 1,
    borderColor: '#F2D6E3',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  // Rating Card Styles
  ratingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    marginBottom: 20,
    ...shadows.subtle,
  },
  deliveredHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deliveredCheckBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ratingDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 16,
  },
  ratingSection: {
    width: '100%',
  },
  ratingSectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionIconBadgeFood: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FFEDD5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  reviewItemsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  reviewItemsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  reviewItemChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  riderReviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  riderAvatarReview: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  verifiedPartnerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 6,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginVertical: 8,
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#FEF3C7',
  },
  starTouch: {
    padding: 4,
  },
  sentimentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF3C7',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignSelf: 'center',
    marginTop: 4,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  sentimentBadgeRider: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ECFDF5',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignSelf: 'center',
    marginTop: 4,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  complimentTag: {
    backgroundColor: '#F8FAFC',
    borderRadius: 20,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  complimentTagActive: {
    backgroundColor: '#EA580C',
    borderColor: '#EA580C',
  },
  complimentTagActiveRider: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  messageHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  reviewCommentInput: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 12,
    fontSize: 14,
    color: '#0F172A',
    minHeight: 76,
    textAlignVertical: 'top',
  },
  charCountRow: {
    alignItems: 'flex-end',
    marginTop: 4,
  },
  submitReviewBtn: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 14,
    ...shadows.subtle,
  },
  submittedCardSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  submittedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  submittedMiniBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  thankYouBox: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  thankYouCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  submittedReviewCard: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 14,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  submittedScoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 4,
  },
  submittedScoreItem: {
    alignItems: 'center',
  },
  submittedScoreDivider: {
    width: 1,
    height: 36,
    backgroundColor: '#CBD5E1',
  },
  submittedTagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  submittedTagBadgeFood: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FFEDD5',
    borderRadius: 12,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  submittedTagBadgeRider: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#DCFCE7',
    borderRadius: 12,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  submittedCommentBox: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  thankYouActionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    width: '100%',
  },
  editReviewBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 14,
    height: 44,
  },
  viewOrdersBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 14,
    height: 44,
  },
  bottomActions: {
    alignItems: 'center',
    marginTop: 6,
  },
  helpLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  // Message Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(22, 62, 50, 0.45)',
    justifyContent: 'flex-end',
  },
  messageSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  riderMiniAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFE8F2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtn: {
    padding: 4,
  },
  presetPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  presetPill: {
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  presetPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  messageTextInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 12,
    fontSize: 14,
    color: '#111827',
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  sendMessageBtn: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendMessageBtnDisabled: {
    backgroundColor: '#B4BFB8',
  },
  etaPillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  recenterMiniBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FCE7F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deliveryOtpContainer: {
    backgroundColor: '#FFF0F6',
    borderWidth: 1.5,
    borderColor: '#FBCFE8',
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  otpHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  otpValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  otpNumberText: {
    fontSize: 26,
    letterSpacing: 4,
    color: colors.primary,
  },
  otpExplainerText: {
    fontSize: 12,
    marginLeft: 10,
    flex: 1,
    lineHeight: 16,
  },
  stageActiveTag: {
    backgroundColor: 'rgba(255, 43, 133, 0.1)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  stageMacroBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  stageMacroChip: {
    backgroundColor: '#FFF0F6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  stageHygieneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  devSimulatorCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: spacing.sm,
    marginTop: spacing.md,
  },
  devHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  autoAdvanceBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  devButtonsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  devMiniBtn: {
    flex: 1,
    minHeight: 36,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  devPrimaryBtn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  devActiveToggle: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    minHeight: 52,
  },
  summaryIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF0F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryContentBody: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  macroGridRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.md,
  },
  macroGridCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    padding: 8,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  itemsListWrap: {
    marginBottom: spacing.sm,
  },
  summaryItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  billDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: spacing.xs,
  },
  billLineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  billGrandTotalRow: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    marginTop: 4,
  },
  addressBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: spacing.sm,
    borderRadius: radius.sm,
    marginTop: spacing.sm,
  },
  paymentMethodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  drawerSupportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.md,
    marginTop: spacing.md,
  },
  reorderCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    minHeight: 48,
    paddingVertical: 12,
    borderRadius: radius.lg,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
});
