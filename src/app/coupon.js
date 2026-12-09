/**
 * Macra Food — Apply Coupon Screen (Screen 3)
 * Handles coupon validation, error/expiry messaging, and promo card application.
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppInput,
  AppIcon,
  PrimaryButton,
  LoadingIndicator,
} from '../components';
import couponRepository from '../repositories/couponRepository';
import useCartStore from '../store/useCartStore';

export default function CouponScreen() {
  const router = useRouter();
  const { getSubtotal, getDeliveryFee, applyCoupon, appliedCoupon } = useCartStore();

  const [inputCode, setInputCode] = useState('');
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message }

  const subtotal = getSubtotal();

  useEffect(() => {
    loadCoupons();
  }, []);

  const loadCoupons = async () => {
    try {
      setLoading(true);
      const res = await couponRepository.getAvailableCoupons();
      if (res.success) {
        setAvailableCoupons(res.coupons);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleApplyCode = async (codeToApply) => {
    const code = codeToApply || inputCode;
    if (!code || code.trim() === '') {
      setFeedback({ type: 'error', message: 'Please enter a coupon code.' });
      return;
    }

    try {
      setValidating(true);
      setFeedback(null);
      const res = await couponRepository.validateCoupon(code, subtotal, getDeliveryFee());

      if (res.isValid) {
        applyCoupon(res.coupon);
        setFeedback({ type: 'success', message: res.message });
        setTimeout(() => {
          router.back();
        }, 800);
      } else {
        setFeedback({ type: 'error', message: res.error });
      }
    } finally {
      setValidating(false);
    }
  };

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.container}
      header={
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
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
              containerStyle={styles.inputContainer}
            />
          </View>
          <Pressable
            onPress={() => handleApplyCode(inputCode)}
            disabled={validating || !inputCode.trim()}
            style={[
              styles.applyBtn,
              (!inputCode.trim() || validating) && styles.applyBtnDisabled,
            ]}
          >
            {validating ? (
              <LoadingIndicator size="small" color="#FFFFFF" />
            ) : (
              <AppText variant="caption" weight="bold" color="#FFFFFF">
                APPLY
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
            <AppIcon
              name={feedback.type === 'success' ? 'check' : 'alert'}
              size={13}
              color={feedback.type === 'success' ? colors.primary : colors.error}
            />
            <AppText
              variant="caption"
              weight="bold"
              color={feedback.type === 'success' ? colors.primary : colors.error}
              style={{ marginLeft: 5 }}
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
            const isEligible = subtotal >= coupon.minOrderAmount;
            const isCurrentlyApplied = appliedCoupon?.code === coupon.code;

            return (
              <View key={coupon.code} style={styles.couponCard}>
                <View style={styles.cardTopRow}>
                  <View style={styles.codeBadge}>
                    <AppText variant="caption" weight="heavy" color={colors.forestGreen}>
                      {coupon.code}
                    </AppText>
                  </View>

                  <Pressable
                    onPress={() => handleApplyCode(coupon.code)}
                    disabled={isCurrentlyApplied || validating}
                    style={[
                      styles.cardApplyBtn,
                      isCurrentlyApplied && styles.cardAppliedBtn,
                      !isEligible && styles.cardIneligibleBtn,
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

                <AppText variant="body" weight="heavy" color={colors.forestGreenDark} style={styles.couponTitle}>
                  {coupon.title}
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} style={styles.couponDesc}>
                  {coupon.description}
                </AppText>

                <View style={styles.cardFooter}>
                  <AppText variant="tiny" color={colors.textMuted}>
                    Min. order: ₹{coupon.minOrderAmount} • Expires: {coupon.expiryDate}
                  </AppText>
                  {!isEligible && (
                    <AppText variant="tiny" weight="bold" color={colors.coral}>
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
    borderRadius: radius.md,
    height: 48,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  applyBtnDisabled: {
    backgroundColor: colors.border,
  },
  feedbackBanner: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.sm,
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
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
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
    lineHeight: 18,
    marginBottom: spacing.sm,
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: spacing.xs + 2,
  },
  loader: {
    marginVertical: spacing.xl,
  },
});

