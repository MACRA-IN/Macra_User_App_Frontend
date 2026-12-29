/**
 * Macra Food — Apply Coupon Screen
 * Handles coupon validation, error/expiry messaging, auto-apply for valid offers,
 * input syncing, and a "Congratulations!" celebration effect.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppInput,
  AppIcon,
  LoadingIndicator,
  CouponCelebration,
} from '../components';
import couponRepository from '../repositories/couponRepository';
import useCartStore from '../store/useCartStore';

export default function CouponScreen() {
  const router = useRouter();
  const {
    getSubtotal,
    getDeliveryFee,
    applyCoupon,
    removeCoupon,
    appliedCoupon,
    couponManuallyRemoved,
  } = useCartStore();

  const [inputCode, setInputCode] = useState(appliedCoupon?.code || '');
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message }
  const [celebration, setCelebration] = useState(null); // { code, discount, returnBack }

  const subtotal = getSubtotal();

  // Keep input field synced when an applied coupon is already active
  useEffect(() => {
    if (appliedCoupon?.code) {
      setInputCode(appliedCoupon.code);
    }
  }, [appliedCoupon?.code]);

  const estimateDiscount = useCallback(
    (coupon) => {
      if (!coupon || subtotal < (coupon.minOrderAmount || 0)) return 0;
      if (coupon.type === 'FREE_DELIVERY') {
        const fee = getDeliveryFee();
        return coupon.maxDiscount ? Math.min(fee, coupon.maxDiscount) : fee;
      }
      if (coupon.discountType === 'FLAT') {
        return Math.min(coupon.discountValue || 0, subtotal);
      }
      if (coupon.discountType === 'PERCENTAGE') {
        const raw = Math.round((subtotal * (coupon.discountValue || 0)) / 100);
        return coupon.maxDiscount ? Math.min(raw, coupon.maxDiscount) : raw;
      }
      return 0;
    },
    [subtotal, getDeliveryFee]
  );

  const handleApplyCode = useCallback(
    async (codeToApply, options = {}) => {
      const { auto = false, goBackOnSuccess = !auto } = options;
      const cleanCode = String(codeToApply ?? inputCode).trim().toUpperCase();
      if (!cleanCode) {
        if (!auto) {
          setFeedback({ type: 'error', message: 'Please enter a coupon code.' });
        }
        return false;
      }

      try {
        setValidating(true);
        setFeedback(null);
        const res = await couponRepository.validateCoupon(cleanCode, subtotal, getDeliveryFee());

        if (res.isValid) {
          applyCoupon(res.coupon);
          setInputCode(res.coupon.code);
          setFeedback({ type: 'success', message: res.message });
          setCelebration({
            code: res.coupon.code,
            discount: res.coupon.computedDiscount ?? estimateDiscount(res.coupon),
            autoApplied: auto,
            returnBack: goBackOnSuccess,
          });
          return true;
        }
        if (!auto) {
          setFeedback({ type: 'error', message: res.error });
        }
        return false;
      } finally {
        setValidating(false);
      }
    },
    [inputCode, subtotal, getDeliveryFee, applyCoupon, estimateDiscount]
  );

  useEffect(() => {
    let active = true;
    const loadCoupons = async () => {
      try {
        setLoading(true);
        const res = await couponRepository.getAvailableCoupons();
        if (!active) return;
        const list = res.success && Array.isArray(res.coupons) ? res.coupons : [];
        // Load available offers so user can see suggestions and tap APPLY
        setAvailableCoupons(list);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadCoupons();
    return () => {
      active = false;
    };
  }, []);

  const handleCloseCelebration = useCallback(() => {
    const shouldGoBack = Boolean(celebration?.returnBack);
    setCelebration(null);
    if (shouldGoBack) {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/cart');
      }
    }
  }, [celebration, router]);

  const handleRemoveApplied = () => {
    removeCoupon();
    setInputCode('');
    setFeedback(null);
  };

  const isAppliedCodeInput =
    Boolean(appliedCoupon?.code) && inputCode.trim().toUpperCase() === appliedCoupon.code;

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.container}
      header={
        <View style={styles.header}>
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/cart'))} style={styles.backBtn} hitSlop={8}>
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.headerTitles}>
            <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
              Coupons & Offers
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Order Subtotal: ₹{subtotal}
            </AppText>
          </View>
        </View>
      }
    >
      <CouponCelebration
        visible={Boolean(celebration)}
        code={celebration?.code}
        discount={celebration?.discount}
        onClose={handleCloseCelebration}
      />

      {/* Manual Input Box */}
      <View style={styles.inputCard}>
        <View style={styles.inputRow}>
          <View style={styles.inputFlex}>
            <AppInput
              value={inputCode}
              onChangeText={(text) => {
                setInputCode(text.toUpperCase());
                if (feedback) setFeedback(null);
              }}
              placeholder="ENTER COUPON CODE"
              autoCapitalize="characters"
              style={styles.inputContainer}
            />
          </View>
          <Pressable
            onPress={() => (isAppliedCodeInput ? handleRemoveApplied() : handleApplyCode(inputCode))}
            disabled={validating || (!inputCode.trim() && !isAppliedCodeInput)}
            style={[
              styles.applyBtn,
              isAppliedCodeInput && styles.removeInputBtn,
              (!inputCode.trim() || validating) && !isAppliedCodeInput && styles.applyBtnDisabled,
            ]}
          >
            {validating ? (
              <LoadingIndicator size="small" color="#FFFFFF" />
            ) : (
              <AppText
                variant="caption"
                weight="bold"
                color={isAppliedCodeInput ? colors.primary : '#FFFFFF'}
              >
                {isAppliedCodeInput ? 'REMOVE' : 'APPLY'}
              </AppText>
            )}
          </Pressable>
        </View>

        {/* Feedback message */}
        {feedback && (
          <View
            style={[
              styles.feedbackBanner,
              feedback.type === 'success' ? styles.feedbackSuccess : styles.feedbackError,
            ]}
          >
            <View style={styles.feedbackIconWrap}>
              <AppIcon
                name={feedback.type === 'success' ? 'check' : 'alert'}
                size={14}
                color={feedback.type === 'success' ? colors.primary : colors.error}
              />
            </View>
            <AppText
              variant="caption"
              weight="bold"
              color={feedback.type === 'success' ? colors.primary : colors.error}
              style={styles.feedbackText}
            >
              {feedback.message}
            </AppText>
          </View>
        )}
      </View>

      {/* Available Coupons Section */}
      <View style={styles.couponsSection}>
        <AppText variant="caption" weight="heavy" color={colors.textMuted} style={styles.sectionHeader}>
          AVAILABLE OFFERS
        </AppText>

        {loading ? (
          <LoadingIndicator style={styles.loader} />
        ) : (
          availableCoupons.map((coupon) => {
            const isEligible = subtotal >= (coupon.minOrderAmount || 0);
            const isCurrentlyApplied = appliedCoupon?.code === coupon.code;
            const hasDescription = Boolean(coupon.description && coupon.description.trim());

            return (
              <View
                key={coupon.code}
                style={[styles.couponCard, isCurrentlyApplied && styles.couponCardApplied]}
              >
                <View style={styles.cardTopRow}>
                  <View style={styles.codeBadge}>
                    <AppText variant="caption" weight="heavy" color={colors.forestGreen}>
                      {coupon.code}
                    </AppText>
                  </View>

                  <View style={styles.cardActionRow}>
                    {isCurrentlyApplied && (
                      <Pressable onPress={handleRemoveApplied} style={styles.cardRemoveLink} hitSlop={6}>
                        <AppText variant="caption" weight="bold" color={colors.error}>
                          Remove
                        </AppText>
                      </Pressable>
                    )}
                    <Pressable
                      onPress={() => handleApplyCode(coupon.code)}
                      disabled={isCurrentlyApplied || validating}
                      style={[
                        styles.cardApplyBtn,
                        isCurrentlyApplied && styles.cardAppliedBtn,
                        !isEligible && !isCurrentlyApplied && styles.cardIneligibleBtn,
                      ]}
                    >
                      <AppText
                        variant="caption"
                        weight="bold"
                        color={
                          isCurrentlyApplied
                            ? colors.primary
                            : isEligible
                            ? '#FFFFFF'
                            : colors.textMuted
                        }
                      >
                        {isCurrentlyApplied ? 'APPLIED' : 'APPLY'}
                      </AppText>
                    </Pressable>
                  </View>
                </View>

                <AppText
                  variant="body"
                  weight="heavy"
                  color={colors.forestGreenDark}
                  style={[styles.couponTitle, !hasDescription && { marginBottom: spacing.sm }]}
                >
                  {coupon.title}
                </AppText>
                {hasDescription && (
                  <AppText variant="caption" color={colors.textSecondary} style={styles.couponDesc}>
                    {coupon.description}
                  </AppText>
                )}

                <View style={styles.cardFooter}>
                  <AppText variant="tiny" color={colors.textMuted}>
                    Min. order: ₹{coupon.minOrderAmount}
                    {coupon.expiryDate ? ` • Expires: ${coupon.expiryDate}` : ''}
                  </AppText>
                  {!isEligible && (
                    <AppText variant="tiny" weight="bold" color={colors.coral} style={styles.unlockText}>
                      Add ₹{coupon.minOrderAmount - subtotal} more to unlock
                    </AppText>
                  )}
                </View>
              </View>
            );
          })
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  headerTitles: {
    flex: 1,
  },
  inputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  inputFlex: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: 0,
  },
  applyBtn: {
    backgroundColor: colors.forestGreen,
    borderRadius: radius.input,
    height: 52,
    minWidth: 88,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeInputBtn: {
    backgroundColor: colors.sageGreenLight,
    borderWidth: 1,
    borderColor: colors.forestGreen,
  },
  applyBtnDisabled: {
    backgroundColor: colors.border,
  },
  feedbackBanner: {
    marginTop: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  feedbackIconWrap: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  feedbackText: {
    flex: 1,
  },
  feedbackSuccess: {
    backgroundColor: colors.sageGreenLight,
  },
  feedbackError: {
    backgroundColor: '#FEE2E2',
  },
  couponsSection: {
    marginTop: spacing.xs,
  },
  sectionHeader: {
    marginBottom: spacing.sm,
  },
  couponCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  couponCardApplied: {
    borderColor: colors.accent,
    backgroundColor: '#FFF9FC',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  cardActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  cardRemoveLink: {
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  codeBadge: {
    backgroundColor: colors.sageGreenLight,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.forestGreen,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.xs,
  },
  cardApplyBtn: {
    backgroundColor: colors.forestGreen,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  cardAppliedBtn: {
    backgroundColor: colors.sageGreenLight,
    borderWidth: 1,
    borderColor: colors.forestGreen,
  },
  cardIneligibleBtn: {
    backgroundColor: '#E5E7EB',
  },
  couponTitle: {
    marginTop: 4,
    marginBottom: 2,
  },
  couponDesc: {
    marginBottom: spacing.sm,
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: spacing.xs + 2,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 4,
  },
  unlockText: {
    marginTop: 2,
  },
  loader: {
    marginVertical: spacing.xl,
  },
});
