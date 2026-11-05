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
];

const RIDER_COMPLIMENTS = [
  'Fast Delivery',
  'Polite & Courteous',
  'Contactless Drop',
  'Followed Notes',
  'Safe Driving',
];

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
  const [foodRating, setFoodRating] = useState(5);
  const [riderRating, setRiderRating] = useState(5);
  const [selectedFoodTags, setSelectedFoodTags] = useState(['Fresh & Hot', 'Neatly Packed']);
  const [selectedRiderTags, setSelectedRiderTags] = useState(['Fast Delivery', 'Polite & Courteous']);
  const [reviewComment, setReviewComment] = useState('');
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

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
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Continuous movement loop for the rider in the map
  useEffect(() => {
    let loopAnimation;
    if (stageIndex === 3) {
      // Loop rider moving between kitchen and customer home
      loopAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(mapMoveAnim, {
            toValue: 1,
            duration: 6500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
          Animated.timing(mapMoveAnim, {
            toValue: 0,
            duration: 6500,
            easing: Easing.inOut(Easing.ease),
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

  // Pulse animation for the vehicle radar
  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.4,
          duration: 900,
          useNativeDriver: false,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: false,
        }),
      ])
    );
    pulseLoop.start();
    return () => pulseLoop.stop();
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
      setRatingSubmitted(false);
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

  const handleToggleRiderTag = (tag) => {
    if (selectedRiderTags.includes(tag)) {
      setSelectedRiderTags(selectedRiderTags.filter((t) => t !== tag));
    } else {
      setSelectedRiderTags([...selectedRiderTags, tag]);
    }
  };

  const handleSubmitRating = () => {
    setRatingSubmitted(true);
    Alert.alert(
      'Thank you for your rating!',
      `You gave ${foodRating} stars for the food and ${riderRating} stars for Rohan. Your review has been recorded.`
    );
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
                      <AppText variant="tiny" weight="heavy" color={colors.primary}>
                        LIVE GPS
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
                      Meal Delivered!
                    </AppText>
                    <AppText variant="caption" color="#59675E">
                      Rate your food & delivery partner experience
                    </AppText>
                  </View>
                </View>

                {!ratingSubmitted ? (
                  <>
                    <View style={styles.ratingDivider} />

                    {/* Section A: Food & Meal Rating */}
                    <View style={styles.ratingSection}>
                      <View style={styles.ratingSectionTitleRow}>
                        <AppIcon name="utensils" size={16} color={colors.primary} />
                        <AppText
                          variant="body"
                          weight="heavy"
                          color="#183029"
                          style={{ marginLeft: 8 }}
                        >
                          Rate your Food & Meals
                        </AppText>
                      </View>

                      {/* 5 Food Stars */}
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
                              size={28}
                              color={star <= foodRating ? '#E07945' : '#D0D8CF'}
                            />
                          </Pressable>
                        ))}
                      </View>

                      {/* Food Compliment Tags */}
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
                                color={isSelected ? '#FFFFFF' : colors.primary}
                              >
                                {tag}
                              </AppText>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>

                    <View style={styles.ratingDivider} />

                    {/* Section B: Delivery Partner Rating */}
                    <View style={styles.ratingSection}>
                      <View style={styles.ratingSectionTitleRow}>
                        <AppIcon name="truck" size={16} color={colors.primary} />
                        <AppText
                          variant="body"
                          weight="heavy"
                          color="#183029"
                          style={{ marginLeft: 8 }}
                        >
                          Rate Rohan Kumar (Delivery Partner)
                        </AppText>
                      </View>

                      {/* 5 Rider Stars */}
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
                              size={28}
                              color={star <= riderRating ? colors.primary : '#D0D8CF'}
                            />
                          </Pressable>
                        ))}
                      </View>

                      {/* Rider Compliment Tags */}
                      <View style={styles.tagsWrap}>
                        {RIDER_COMPLIMENTS.map((tag) => {
                          const isSelected = selectedRiderTags.includes(tag);
                          return (
                            <Pressable
                              key={tag}
                              onPress={() => handleToggleRiderTag(tag)}
                              style={[
                                styles.complimentTag,
                                isSelected && styles.complimentTagActiveRider,
                              ]}
                            >
                              <AppText
                                variant="caption"
                                weight={isSelected ? 'heavy' : 'medium'}
                                color={isSelected ? '#FFFFFF' : colors.primary}
                              >
                                {tag}
                              </AppText>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>

                    <View style={styles.ratingDivider} />

                    {/* Section C: Customer Message & Feedback Box */}
                    <View style={styles.ratingSection}>
                      <AppText variant="caption" weight="heavy" color="#59675E" style={{ marginBottom: 6 }}>
                        MESSAGE OR SUGGESTION (OPTIONAL)
                      </AppText>
                      <TextInput
                        value={reviewComment}
                        onChangeText={setReviewComment}
                        placeholder="Tell the chef or delivery partner about your meal..."
                        placeholderTextColor="#8A978E"
                        multiline
                        numberOfLines={3}
                        style={styles.reviewCommentInput}
                      />

                      <Pressable
                        onPress={handleSubmitRating}
                        style={({ pressed }) => [
                          styles.submitReviewBtn,
                          pressed && { opacity: 0.88 },
                        ]}
                      >
                        <AppText variant="body" weight="heavy" color="#FFFFFF">
                          Submit Rating & Review
                        </AppText>
                      </Pressable>
                    </View>
                  </>
                ) : (
                  <View style={styles.thankYouBox}>
                    <View style={styles.thankYouCircle}>
                      <AppIcon name="check" size={24} color="#FFFFFF" />
                    </View>
                    <AppText variant="h3" weight="heavy" color={colors.primary} style={{ marginTop: 12 }}>
                      Thank you for your feedback!
                    </AppText>
                    <AppText
                      variant="bodySmall"
                      color="#59675E"
                      style={{ textAlign: 'center', marginTop: 4, paddingHorizontal: 16 }}
                    >
                      Your rating helps Chef and Rohan maintain clean, reliable service.
                    </AppText>
                    <Pressable
                      onPress={() => router.push('/home')}
                      style={styles.returnHomeBtn}
                    >
                      <AppText variant="bodySmall" weight="heavy" color={colors.primary}>
                        Return to Menu
                      </AppText>
                    </Pressable>
                  </View>
                )}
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
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    padding: 18,
    marginBottom: 20,
    ...shadows.subtle,
  },
  deliveredHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deliveredCheckBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ratingDivider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 14,
  },
  ratingSection: {
    width: '100%',
  },
  ratingSectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  starTouch: {
    padding: 2,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  complimentTag: {
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  complimentTagActive: {
    backgroundColor: '#E07945',
    borderColor: '#E07945',
  },
  complimentTagActiveRider: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  reviewCommentInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 12,
    fontSize: 14,
    color: '#111827',
    minHeight: 70,
    textAlignVertical: 'top',
  },
  submitReviewBtn: {
    backgroundColor: colors.primary,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 14,
  },
  thankYouBox: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  thankYouCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  returnHomeBtn: {
    backgroundColor: '#FFF5F8',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F2D6E3',
    paddingVertical: 10,
    paddingHorizontal: 20,
    marginTop: 16,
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
