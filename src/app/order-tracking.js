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
import useCustomerStore from '../store/useCustomerStore';

// 5 Stages matching Reference
export const LIVE_TRACKING_STAGES = [
  {
    key: 'CONFIRMED',
    label: 'Order Confirmed',
    subtext: 'Kitchen accepted your order ticket',
    etaMinutes: 25,
  },
  {
    key: 'COOKING',
    label: 'Cooking Your Meal',
    subtext: 'Chef is freshly preparing clean ingredients',
    etaMinutes: 20,
  },
  {
    key: 'PICKUP',
    label: 'Preparing for Pickup',
    subtext: 'Packing securely in sealed thermal bag',
    etaMinutes: 15,
  },
  {
    key: 'OUT_FOR_DELIVERY',
    label: 'Out for Delivery',
    subtext: 'On the way to your door',
    etaMinutes: 12,
  },
  {
    key: 'DELIVERED',
    label: 'Delivered',
    subtext: 'Handed over safely at your doorstep',
    etaMinutes: 0,
  },
];

const MOCK_RIDER = {
  name: 'Rohan Kumar',
  role: 'Delivery partner · Bike',
  initials: 'RK',
  phone: '+91 98765 12345',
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
  const [sentMessageToast, setSentMessageToast] = useState('');

  // Rating & Feedback State (Active upon stageIndex === 4 / Delivered)
  // By default empty stars (0) for both Food and Delivery partner
  const [foodRating, setFoodRating] = useState(0);
  const [riderRating, setRiderRating] = useState(0);
  const [selectedFoodTags, setSelectedFoodTags] = useState([]);
  const [reviewComment, setReviewComment] = useState('');
  const [foodSubmitted, setFoodSubmitted] = useState(false);
  const [riderSubmitted, setRiderSubmitted] = useState(false);

  // Entrance Animations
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
      }
    } finally {
      setLoading(false);
    }
  };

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
    const url = `tel:${MOCK_RIDER.phone.replace(/\s+/g, '')}`;
    Linking.canOpenURL(url)
      .then((supported) => {
        if (supported) {
          Linking.openURL(url);
        } else {
          Alert.alert('Call Delivery Partner', `Dial ${MOCK_RIDER.phone} directly.`);
        }
      })
      .catch(() => {
        Alert.alert('Delivery Partner Contact', `Phone: ${MOCK_RIDER.phone}`);
      });
  };

  const handleSendMessageToRider = () => {
    if (!riderMessage.trim()) return;
    const note = riderMessage.trim();
    setShowMessageModal(false);
    setSentMessageToast(`Message sent to Rohan: "${note}"`);
    setRiderMessage('');

    // Clear confirmation after 4 seconds
    setTimeout(() => {
      setSentMessageToast('');
    }, 4000);
  };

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
        riderName: MOCK_RIDER.name,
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
    Alert.alert('Rider Rating Submitted!', `Thank you! You rated Rohan Kumar ${riderRating} stars.`);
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
  const orderId = order?.id || 'MC1048';
  const totalAmount = order?.totalAmount != null ? Math.round(order.totalAmount) : 498;
  const paymentMethod = order?.paymentMethod || 'UPI';
  const deliveryAddress =
    order?.deliveryAddress || 'Home · 24, 2nd Cross, Indiranagar · 560038';
  const etaMinutes = currentStage.etaMinutes;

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
                <AppText variant="body" weight="heavy" color="#183029">
                  {etaMinutes > 0 ? `ETA ${etaMinutes} min` : 'Delivered'}
                </AppText>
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
            <View style={[styles.cardContainer, styles.riderCard]}>
              {/* First Row: Delivery Person Avatar & Name Details */}
              <View style={styles.riderFirstRow}>
                <View style={styles.riderAvatar}>
                  <AppText variant="body" weight="heavy" color={colors.primary}>
                    {MOCK_RIDER.initials}
                  </AppText>
                </View>

                <View style={styles.riderTextGroup}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <AppText variant="body" weight="heavy" color="#183029">
                      {MOCK_RIDER.name}
                    </AppText>
                    <View style={styles.riderVerifiedPill}>
                      <AppIcon name="check" size={10} color="#FFFFFF" />
                      <AppText variant="tiny" weight="bold" color="#FFFFFF" style={{ marginLeft: 3 }}>
                        Verified
                      </AppText>
                    </View>
                  </View>
                  <AppText variant="caption" color="#59675E" style={{ marginTop: 2 }}>
                    {MOCK_RIDER.role}
                  </AppText>
                </View>
              </View>

              {/* Second Row: Message and Call Options side by side */}
              <View style={styles.riderSecondRow}>
                <Pressable
                  onPress={() => setShowMessageModal(true)}
                  style={({ pressed }) => [
                    styles.riderActionBtnHalf,
                    pressed && { opacity: 0.75 },
                  ]}
                  hitSlop={8}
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
                        <AppText
                          variant="body"
                          weight={isActive || isCompleted ? 'heavy' : 'medium'}
                          color={isActive || isCompleted ? '#183029' : '#8A978E'}
                          style={styles.stageLabel}
                        >
                          {stg.label}
                        </AppText>
                        {isActive && (
                          <AppText
                            variant="caption"
                            color="#59675E"
                            style={styles.activeSubtext}
                          >
                            {stg.subtext}
                          </AppText>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* Dev Simulation Button to cycle through all 5 steps */}
              <Pressable
                onPress={handleSimulateNextStage}
                style={({ pressed }) => [
                  styles.simulateBtn,
                  pressed && { opacity: 0.8 },
                ]}
              >
                <AppIcon name="clock" size={13} color={colors.primary} />
                <AppText
                  variant="caption"
                  weight="bold"
                  color={colors.primary}
                  style={{ marginLeft: 6 }}
                >
                  Simulate Next Stage ({stageIndex + 1}/5)
                </AppText>
              </Pressable>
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
                          Rohan Kumar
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
                        Thank you for rating Rohan Kumar's delivery service.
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
                    {MOCK_RIDER.initials}
                  </AppText>
                </View>
                <View>
                  <AppText variant="body" weight="heavy" color={colors.primary}>
                    Message {MOCK_RIDER.name}
                  </AppText>
                  <AppText variant="tiny" color="#59675E">
                    Active delivery partner · Bike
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
              placeholder="Write a custom note or landmark for Rohan..."
              placeholderTextColor="#8A978E"
              multiline
              numberOfLines={3}
              style={styles.messageTextInput}
            />

            {/* Send Button */}
            <Pressable
              onPress={handleSendMessageToRider}
              disabled={!riderMessage.trim()}
              style={[
                styles.sendMessageBtn,
                !riderMessage.trim() && styles.sendMessageBtnDisabled,
              ]}
            >
              <AppIcon name="send" size={15} color="#FFFFFF" />
              <AppText variant="body" weight="heavy" color="#FFFFFF" style={{ marginLeft: 8 }}>
                Send to Rider
              </AppText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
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
});
