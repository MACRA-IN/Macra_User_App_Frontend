import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { colors, shadows, spacing } from '../../theme';
import AppIcon from '../common/AppIcon';
import AppText from '../common/AppText';
import { fontMetrics } from '../../theme/typography';

const MAX_COMMENT_LENGTH = 500;
const STAR_PINK = '#FF2B85';

function formatCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return Number.isInteger(num) ? String(num) : num.toFixed(2);
}

function getOrderFoodImage(order) {
  const items = Array.isArray(order?.items) ? order.items : [];
  for (const item of items) {
    const uri =
      item?.image ||
      item?.imageUrl ||
      item?.product?.image ||
      item?.product?.imageUrl ||
      item?.product?.thumbnailUrl;
    if (typeof uri === 'string' && uri.trim().length > 0) {
      return uri.trim();
    }
  }
  return null;
}

function computeInitials(name) {
  const cleaned = String(name || '').trim();
  if (!cleaned) return 'DP';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function PinkStarIcon({ filled, size = 30 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2.6l2.85 5.77 6.37.93-4.61 4.49 1.09 6.35L12 17.14l-5.7 3 1.09-6.35-4.61-4.49 6.37-.93L12 2.6z"
        stroke={STAR_PINK}
        strokeWidth={1.8}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill={filled ? STAR_PINK : 'transparent'}
      />
    </Svg>
  );
}

function SendPaperPlaneIcon({ color = '#FFFFFF', size = 18 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function RatingStarRow({ value, disabled, labelPrefix, onChange }) {
  const scales = useRef([1, 2, 3, 4, 5].map(() => new Animated.Value(1))).current;

  const handlePress = (star) => {
    if (disabled) return;
    const anim = scales[star - 1];
    Animated.sequence([
      Animated.timing(anim, { toValue: 1.22, duration: 90, useNativeDriver: Platform.OS !== 'web' }),
      Animated.spring(anim, { toValue: 1, friction: 5, tension: 140, useNativeDriver: Platform.OS !== 'web' }),
    ]).start();
    onChange(star);
  };

  return (
    <View style={styles.starsRow}>
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        return (
          <Pressable
            key={star}
            disabled={disabled}
            onPress={() => handlePress(star)}
            accessibilityRole="button"
            accessibilityLabel={`Rate ${labelPrefix} ${star} out of 5 stars`}
            accessibilityState={{ selected: active, disabled }}
            style={styles.starTouchTarget}
          >
            <Animated.View style={{ transform: [{ scale: scales[star - 1] }] }}>
              <PinkStarIcon filled={active} size={30} />
            </Animated.View>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function OrderDeliveredView({
  order,
  tracking,
  paymentSummary,
  riderName,
  riderInitials,
  onSubmitReview,
  onOpenSummary,
  onOpenFoodReview,
  onOpenRiderReview,
  onReorder,
  reordering = false,
  onHelp,
  onBackHome,
}) {
  const displayId = order?.displayCode || order?.orderCode || order?.id || '';
  const totalAmountLabel = formatCurrency(order?.totalAmount ?? 0);
  const foodImageUri = getOrderFoodImage(order);
  const displayRiderName = riderName || 'Delivery partner';
  const initials = riderInitials || computeInitials(riderName);

  const deliveredStep = (tracking?.steps || []).find((s) => s.key === 'DELIVERED');
  const rawDeliveredAt =
    deliveredStep?.time || order?.deliveredAt || order?.updatedAt || order?.createdAt;
  const deliveredTimeLabel = rawDeliveredAt
    ? new Date(rawDeliveredAt).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'Completed';

  const existingFoodRating = Number(order?.review?.foodRating || 0);
  const existingRiderRating = Number(order?.review?.riderRating || 0);
  const isFoodSubmitted = existingFoodRating > 0;
  const isRiderSubmitted = existingRiderRating > 0;

  const [foodRating, setFoodRating] = useState(existingFoodRating);
  const [foodComment, setFoodComment] = useState(
    order?.review?.comment || order?.review?.feedbackMessage || ''
  );
  const [submittingFood, setSubmittingFood] = useState(false);
  const [foodError, setFoodError] = useState('');

  const [riderRating, setRiderRating] = useState(existingRiderRating);
  const [riderComment, setRiderComment] = useState('');
  const [submittingRider, setSubmittingRider] = useState(false);
  const [riderError, setRiderError] = useState('');

  useEffect(() => {
    if (existingFoodRating > 0) {
      setFoodRating(existingFoodRating);
      setFoodComment(order?.review?.comment || order?.review?.feedbackMessage || '');
    }
  }, [existingFoodRating, order?.review?.comment, order?.review?.feedbackMessage]);

  useEffect(() => {
    if (existingRiderRating > 0) {
      setRiderRating(existingRiderRating);
    }
  }, [existingRiderRating]);

  const handleSubmitFood = async () => {
    if (isFoodSubmitted || foodRating < 1 || submittingFood) return;
    if (!onSubmitReview) {
      onOpenFoodReview?.();
      return;
    }
    setFoodError('');
    setSubmittingFood(true);
    try {
      await onSubmitReview({
        foodRating,
        comment: foodComment.trim(),
      });
    } catch (err) {
      setFoodError(err?.message || 'Could not save your food rating. Please try again.');
    } finally {
      setSubmittingFood(false);
    }
  };

  const handleSubmitRider = async () => {
    if (isRiderSubmitted || riderRating < 1 || submittingRider) return;
    if (!onSubmitReview) {
      onOpenRiderReview?.();
      return;
    }
    setRiderError('');
    setSubmittingRider(true);
    try {
      const trimmed = riderComment.trim();
      await onSubmitReview({
        riderRating,
        riderName: displayRiderName,
        ...(trimmed ? { comment: trimmed } : {}),
      });
    } catch (err) {
      setRiderError(err?.message || 'Could not save your rider rating. Please try again.');
    } finally {
      setSubmittingRider(false);
    }
  };

  const paymentPillText = (() => {
    const raw = String(paymentSummary || 'Paid').trim();
    if (/cod/i.test(raw) && /paid/i.test(raw)) return 'Cash paid';
    return raw;
  })();

  const isPaymentPending = /payable|pending|unpaid/i.test(paymentPillText);
  const canSendFood = !isFoodSubmitted && foodRating >= 1 && !submittingFood;
  const canSendRider = !isRiderSubmitted && riderRating >= 1 && !submittingRider;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Hero Completion Card */}
        <View style={styles.heroCard}>
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
              <Defs>
                <LinearGradient id="heroBlushGrad" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor="#FFF5FA" stopOpacity="1" />
                  <Stop offset="0.55" stopColor="#FFEBF4" stopOpacity="1" />
                  <Stop offset="1" stopColor="#FFDCEC" stopOpacity="1" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100" height="100" fill="url(#heroBlushGrad)" />
            </Svg>
          </View>

          <View style={styles.checkBadge}>
            <AppIcon name="check" size={30} color="#FFFFFF" strokeWidth={3.2} />
          </View>
          <AppText variant="h1" weight="bold" color="#0F172A" align="center" style={styles.heroTitle}>
            Delivered fresh!
          </AppText>
          <AppText variant="body" color="#475569" align="center" style={styles.heroSubtitle}>
            We hope you enjoyed your meal.
          </AppText>

          <View style={styles.metaGrid}>
            <View style={styles.metaCell}>
              <AppText variant="caption" color="#64748B">
                Order ID
              </AppText>
              <AppText variant="body" weight="bold" color="#0F172A" numberOfLines={1}>
                #{displayId}
              </AppText>
            </View>
            <View style={styles.metaCell}>
              <AppText variant="caption" color="#64748B">
                Delivered at
              </AppText>
              <AppText variant="body" weight="bold" color="#0F172A" numberOfLines={1}>
                {deliveredTimeLabel}
              </AppText>
            </View>
            <View style={styles.metaCell}>
              <AppText variant="caption" color="#64748B">
                Total
              </AppText>
              <AppText variant="heading" weight="bold" color={STAR_PINK}>
                ₹{totalAmountLabel}
              </AppText>
            </View>
            <View style={styles.metaCell}>
              <AppText variant="caption" color="#64748B">
                Payment
              </AppText>
              <View style={[styles.paymentPill, isPaymentPending && styles.paymentPillPending]}>
                <AppText
                  variant="caption"
                  weight="bold"
                  color={isPaymentPending ? '#B45309' : '#15803D'}
                >
                  {paymentPillText}
                </AppText>
              </View>
            </View>
          </View>
        </View>

        {/* Inline Food Rating Card */}
        <View style={styles.ratingCard}>
          <View style={styles.ratingHeaderRow}>
            {foodImageUri ? (
              <Image source={{ uri: foodImageUri }} style={styles.foodThumb} resizeMode="cover" />
            ) : (
              <View style={styles.foodThumbFallback}>
                <AppIcon name="utensils" size={24} color={STAR_PINK} />
              </View>
            )}

            <View style={styles.ratingHeaderBody}>
              <AppText variant="heading" weight="bold" color="#0F172A" style={styles.ratingHeading}>
                Rate your food
              </AppText>
              <RatingStarRow
                value={foodRating}
                disabled={isFoodSubmitted || submittingFood}
                labelPrefix="food"
                onChange={(star) => {
                  setFoodRating(star);
                  if (foodError) setFoodError('');
                }}
              />
            </View>
          </View>

          <AppText variant="caption" weight="semibold" color="#334155" style={styles.commentLabel}>
            Your comments (optional)
          </AppText>
          <View style={[styles.commentWrap, isFoodSubmitted && styles.commentWrapReadonly]}>
            <TextInput
              value={foodComment}
              onChangeText={(text) => setFoodComment(text.slice(0, MAX_COMMENT_LENGTH))}
              editable={!isFoodSubmitted && !submittingFood}
              multiline
              maxLength={MAX_COMMENT_LENGTH}
              placeholder="Tell us about taste, freshness or packaging..."
              placeholderTextColor="#94A3B8"
              style={styles.commentInputInner}
              textAlignVertical="top"
            />
            {!isFoodSubmitted ? (
              <Pressable
                onPress={handleSubmitFood}
                disabled={!canSendFood}
                accessibilityRole="button"
                accessibilityLabel="Submit food rating"
                accessibilityState={{ disabled: !canSendFood, busy: submittingFood }}
                style={({ pressed }) => [
                  styles.sendIconBtn,
                  canSendFood ? styles.sendIconBtnActive : styles.sendIconBtnDisabled,
                  pressed && canSendFood && styles.btnPressed,
                ]}
              >
                {submittingFood ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <SendPaperPlaneIcon color={canSendFood ? '#FFFFFF' : '#94A3B8'} size={17} />
                )}
              </Pressable>
            ) : null}
          </View>
          <View style={styles.commentFooterRow}>
            {isFoodSubmitted ? (
              <View style={styles.submittedInline}>
                <AppIcon name="check-circle" size={14} color="#15803D" />
                <AppText variant="caption" weight="bold" color="#15803D" style={{ marginLeft: 5 }}>
                  Saved ({existingFoodRating}/5)
                </AppText>
              </View>
            ) : (
              <AppText variant="caption" color={foodError ? colors.error : '#64748B'} style={{ flex: 1 }}>
                {foodError || (foodRating < 1 ? 'Tap a star to enable send' : 'Ready to send')}
              </AppText>
            )}
            <AppText variant="caption" color="#64748B">
              {foodComment.length}/{MAX_COMMENT_LENGTH}
            </AppText>
          </View>
        </View>

        {/* Inline Rider Rating Card */}
        <View style={styles.ratingCard}>
          <View style={styles.ratingHeaderRow}>
            <View style={styles.riderAvatarCircle}>
              <AppText variant="title" weight="bold" color="#4A2B3A">
                {initials}
              </AppText>
            </View>

            <View style={styles.ratingHeaderBody}>
              <AppText variant="heading" weight="bold" color="#0F172A" style={styles.ratingHeading}>
                Rate your rider
              </AppText>
              <AppText variant="caption" color="#64748B" numberOfLines={1} style={styles.riderSub}>
                {displayRiderName} · Delivery partner
              </AppText>
              <RatingStarRow
                value={riderRating}
                disabled={isRiderSubmitted || submittingRider}
                labelPrefix="rider"
                onChange={(star) => {
                  setRiderRating(star);
                  if (riderError) setRiderError('');
                }}
              />
            </View>
          </View>

          <AppText variant="caption" weight="semibold" color="#334155" style={styles.commentLabel}>
            Your comments (optional)
          </AppText>
          <View style={[styles.commentWrap, isRiderSubmitted && styles.commentWrapReadonly]}>
            <TextInput
              value={riderComment}
              onChangeText={(text) => setRiderComment(text.slice(0, MAX_COMMENT_LENGTH))}
              editable={!isRiderSubmitted && !submittingRider}
              multiline
              maxLength={MAX_COMMENT_LENGTH}
              placeholder="Tell us about your delivery experience..."
              placeholderTextColor="#94A3B8"
              style={styles.commentInputInner}
              textAlignVertical="top"
            />
            {!isRiderSubmitted ? (
              <Pressable
                onPress={handleSubmitRider}
                disabled={!canSendRider}
                accessibilityRole="button"
                accessibilityLabel="Submit rider rating"
                accessibilityState={{ disabled: !canSendRider, busy: submittingRider }}
                style={({ pressed }) => [
                  styles.sendIconBtn,
                  canSendRider ? styles.sendIconBtnActive : styles.sendIconBtnDisabled,
                  pressed && canSendRider && styles.btnPressed,
                ]}
              >
                {submittingRider ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <SendPaperPlaneIcon color={canSendRider ? '#FFFFFF' : '#94A3B8'} size={17} />
                )}
              </Pressable>
            ) : null}
          </View>
          <View style={styles.commentFooterRow}>
            {isRiderSubmitted ? (
              <View style={styles.submittedInline}>
                <AppIcon name="check-circle" size={14} color="#15803D" />
                <AppText variant="caption" weight="bold" color="#15803D" style={{ marginLeft: 5 }}>
                  Saved ({existingRiderRating}/5)
                </AppText>
              </View>
            ) : (
              <AppText variant="caption" color={riderError ? colors.error : '#64748B'} style={{ flex: 1 }}>
                {riderError || (riderRating < 1 ? 'Tap a star to enable send' : 'Ready to send')}
              </AppText>
            )}
            <AppText variant="caption" color="#64748B">
              {riderComment.length}/{MAX_COMMENT_LENGTH}
            </AppText>
          </View>
        </View>

        {/* Actions Card */}
        <View style={styles.actionsCard}>
          <Pressable
            onPress={onOpenSummary}
            style={({ pressed }) => [styles.actionRow, pressed && { backgroundColor: '#FFF5F9' }]}
          >
            <View style={styles.actionIconWrap}>
              <AppIcon name="receipt" size={19} color={STAR_PINK} />
            </View>
            <AppText variant="body" weight="bold" color="#0F172A" style={styles.actionText}>
              View order details & bill
            </AppText>
            <AppIcon name="chevron-right" size={17} color="#64748B" />
          </Pressable>

          <View style={styles.rowDivider} />

          <Pressable
            onPress={onReorder}
            disabled={reordering}
            style={({ pressed }) => [styles.actionRow, pressed && { backgroundColor: '#FFF5F9' }]}
          >
            <View style={styles.actionIconWrap}>
              <AppIcon name="refresh-cw" size={18} color="#16A34A" />
            </View>
            <AppText variant="body" weight="bold" color="#0F172A" style={styles.actionText}>
              {reordering ? 'Checking item availability...' : 'Reorder these meals'}
            </AppText>
            <AppIcon name="chevron-right" size={17} color="#64748B" />
          </Pressable>

          <View style={styles.rowDivider} />

          <Pressable
            onPress={onHelp}
            style={({ pressed }) => [styles.actionRow, pressed && { backgroundColor: '#FFF5F9' }]}
          >
            <View style={styles.actionIconWrap}>
              <AppIcon name="help-circle" size={19} color="#64748B" />
            </View>
            <AppText variant="body" weight="bold" color="#0F172A" style={styles.actionText}>
              Get help with this order
            </AppText>
            <AppIcon name="chevron-right" size={17} color="#64748B" />
          </Pressable>
        </View>

        <Pressable
          onPress={onBackHome}
          style={({ pressed }) => [styles.homeBtn, pressed && styles.btnPressed]}
        >
          <AppText variant="heading" weight="bold" color="#FFFFFF">
            Back to home
          </AppText>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    flex: 1,
    backgroundColor: '#FFFBFC',
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    paddingBottom: 32,
    gap: 14,
  },
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FCE1EE',
    paddingHorizontal: 18,
    paddingVertical: 20,
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: '#FFF5FA',
    ...shadows.subtle,
  },
  checkBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: STAR_PINK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    marginTop: 12,
    ...fontMetrics('display'),
  },
  heroSubtitle: {
    marginTop: 4,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    marginTop: 18,
    rowGap: 12,
    columnGap: 12,
  },
  metaCell: {
    width: '47%',
    gap: 2,
  },
  paymentPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#DCFCE7',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 2,
  },
  paymentPillPending: {
    backgroundColor: '#FEF3C7',
  },
  ratingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F3E1EA',
    padding: 16,
    ...shadows.subtle,
  },
  ratingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  foodThumb: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: '#FFF1F6',
    flexShrink: 0,
  },
  foodThumbFallback: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: '#FFF1F6',
    borderWidth: 1,
    borderColor: '#FBCFE8',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  riderAvatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FCE7F3',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  ratingHeaderBody: {
    flex: 1,
    minWidth: 0,
  },
  ratingHeading: {
    ...fontMetrics('title2'),
  },
  riderSub: {
    marginTop: 1,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    maxWidth: 240,
    marginTop: 6,
  },
  starTouchTarget: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentLabel: {
    marginTop: 10,
    marginBottom: 6,
  },
  commentWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    minHeight: 72,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 8,
    gap: 8,
  },
  commentWrapReadonly: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  commentInputInner: {
    flex: 1,
    minHeight: 54,
    ...fontMetrics('callout'),
    color: '#0F172A',
    paddingTop: 2,
    paddingBottom: 2,
  },
  sendIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  sendIconBtnActive: {
    backgroundColor: STAR_PINK,
  },
  sendIconBtnDisabled: {
    backgroundColor: '#F1F5F9',
  },
  commentFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    gap: 8,
  },
  submittedInline: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  btnPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.96 }],
  },
  actionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F3E1EA',
    overflow: 'hidden',
    ...shadows.subtle,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  actionIconWrap: {
    width: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    flex: 1,
    marginLeft: 10,
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginHorizontal: 16,
  },
  homeBtn: {
    height: 50,
    borderRadius: 14,
    backgroundColor: STAR_PINK,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
});
