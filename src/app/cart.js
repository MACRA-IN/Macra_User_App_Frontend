/**
 * Macra Food — Cart / Basket Screen (Screen 1)
 * Complete basket review with itemized customizations, quantity adjustments,
 * edit customization shortcut, coupon application, nutrition aggregates, and transparent billing.
 */

import React from 'react';
import { View, StyleSheet, Pressable, ScrollView, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
  PrimaryButton,
  EmptyState,
  AuthSheet,
} from '../components';
import useCartStore from '../store/useCartStore';
import useCustomerStore from '../store/useCustomerStore';

export default function CartScreen() {
  const router = useRouter();
  const { customer, isAuthenticated, assignedKitchen, selectedLocation, selectedAddress } = useCustomerStore();
  const [showAuthSheet, setShowAuthSheet] = React.useState(false);

  const handleProceedToCheckout = () => {
    if (isAuthenticated && !customer?.isGuest) {
      router.push('/checkout');
    } else {
      setShowAuthSheet(true);
    }
  };
  const {
    items,
    incrementItem,
    decrementItem,
    removeItem,
    clearCart,
    appliedCoupon,
    removeCoupon,
    getSubtotal,
    getDiscountAmount,
    getDeliveryFee,
    getTaxes,
    getPackagingFee,
    getGrandTotal,
    getNutritionalSummary,
  } = useCartStore();

  const subtotal = getSubtotal();
  const discountAmount = getDiscountAmount();
  const deliveryFee = getDeliveryFee();
  const taxes = getTaxes();
  const packagingFee = getPackagingFee();
  const grandTotal = getGrandTotal();
  const nutrition = getNutritionalSummary();

  if (items.length === 0) {
    return (
      <ScreenContainer safeArea contentContainerStyle={styles.emptyContainer}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
            Your Basket
          </AppText>
        </View>

        <EmptyState
          title="Your Basket is Empty"
          description="Explore Macra's chef-crafted protein bowls, keto salads, and clean smoothies."
          actionLabel="Browse Menu"
          onAction={() => router.replace('/home')}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.scrollContent}
      header={
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.headerTitles}>
            <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
              Your Basket
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              {items.reduce((sum, i) => sum + i.quantity, 0)} item(s) from {assignedKitchen?.hubName || assignedKitchen?.name || 'your Macra kitchen'}
            </AppText>
          </View>
          <Pressable onPress={clearCart} hitSlop={8}>
            <AppText variant="caption" weight="bold" color={colors.coral}>
              Clear
            </AppText>
          </Pressable>
        </View>
      }
      footer={
        <View style={styles.footerBar}>
          <View style={styles.footerPriceCol}>
            <AppText variant="tiny" weight="bold" color={colors.muted} style={styles.footerLabel}>
              ESTIMATED TOTAL
            </AppText>
            <AppText variant="title1" weight="heavy" color={colors.forest} style={styles.footerAmount}>
              ₹{grandTotal}
            </AppText>
          </View>

          <PrimaryButton
            title="Continue to checkout"
            icon={<AppIcon name="arrow-right" size={16} color="#FFFFFF" />}
            onPress={handleProceedToCheckout}
            style={styles.checkoutBtn}
          />
        </View>
      }
    >
      <AuthSheet
        visible={showAuthSheet}
        onClose={() => setShowAuthSheet(false)}
        onSuccess={() => {
          setShowAuthSheet(false);
          router.push('/checkout');
        }}
      />
      {/* Auto-Assigned Kitchen Status Pill */}
      <View style={styles.kitchenBar}>
        <View style={styles.kitchenDot} />
        <View style={styles.kitchenTextCol}>
          <AppText variant="caption" weight="bold" color={colors.forestGreen}>
            {assignedKitchen?.name || 'Macra kitchen'}
          </AppText>
          <AppText variant="tiny" color={colors.textSecondary}>
            {assignedKitchen?.estimatedDeliveryMinutes != null
              ? `Cooked fresh to order • ~${assignedKitchen.estimatedDeliveryMinutes} mins delivery`
              : 'Cooked fresh to order'}
          </AppText>
        </View>
        <View style={styles.onlineOnlyTag}>
          <AppText variant="tiny" weight="bold" color={colors.coral}>
            ONLINE ONLY
          </AppText>
        </View>
      </View>

      {/* Cart Items List */}
      <View style={styles.itemsSection}>
        <AppText variant="caption" weight="heavy" color={colors.textMuted} style={styles.sectionHeader}>
          ORDERED MEALS ({items.length})
        </AppText>

        {items.map((item) => {
          const itemKey = item.cartItemId || item.id;
          const hasCustomizations = item.customizations && item.customizations.length > 0;
          const unitPrice = item.unitPrice != null ? item.unitPrice : item.product.price;
          const itemTotal = unitPrice * item.quantity;

          return (
            <View key={itemKey} style={styles.itemCard}>
              <View style={styles.itemMainRow}>
                {/* Dish Photo Thumbnail */}
                {(item.product?.image || item.product?.imageUrl) && (
                  <Image
                    source={{ uri: item.product.image || item.product.imageUrl }}
                    style={styles.cartDishThumb}
                    resizeMode="cover"
                  />
                )}

                {/* Veg / Non-Veg Indicator */}
                <View
                  style={[
                    styles.dietaryBox,
                    { borderColor: item.product.isVeg ? colors.veg : colors.nonVeg },
                  ]}
                >
                  <View
                    style={[
                      styles.dietaryDot,
                      { backgroundColor: item.product.isVeg ? colors.veg : colors.nonVeg },
                    ]}
                  />
                </View>

                {/* Dish Info */}
                <View style={styles.itemInfoCol}>
                  <AppText variant="body" weight="bold" color={colors.forestGreenDark}>
                    {item.product.name}
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    ₹{unitPrice} each
                  </AppText>

                  {/* Customizations tags */}
                  {hasCustomizations && (
                    <View style={styles.customizationsWrap}>
                      {item.customizations.map((c) => (
                        <View key={c.id} style={styles.customChip}>
                          <AppText variant="tiny" color={colors.forestGreen}>
                            + {c.name} {c.price > 0 ? `(₹${c.price})` : ''}
                          </AppText>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Edit Customization Trigger */}
                  {(hasCustomizations || item.product.isCustomizable) && (
                    <Pressable
                      onPress={() =>
                        router.push({
                          pathname: '/cart-edit-item',
                          params: { cartItemId: itemKey },
                        })
                      }
                      style={styles.editCustomBtn}
                      hitSlop={6}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <AppIcon name="edit" size={11} color={colors.primary} />
                        <AppText variant="tiny" weight="bold" color={colors.primary}>
                          Edit Options
                        </AppText>
                      </View>
                    </Pressable>
                  )}
                </View>

                {/* Quantity Stepper & Price */}
                <View style={styles.itemActionCol}>
                  <View style={styles.stepperWrap}>
                    <Pressable
                      onPress={() => decrementItem(itemKey)}
                      style={styles.stepperBtn}
                      hitSlop={6}
                    >
                      <AppText variant="body" weight="bold" color={colors.forestGreen}>
                        -
                      </AppText>
                    </Pressable>
                    <AppText variant="caption" weight="bold" color={colors.forestGreen} style={styles.stepperCount}>
                      {item.quantity}
                    </AppText>
                    <Pressable
                      onPress={() => incrementItem(itemKey)}
                      style={styles.stepperBtn}
                      hitSlop={6}
                    >
                      <AppText variant="body" weight="bold" color={colors.forestGreen}>
                        +
                      </AppText>
                    </Pressable>
                  </View>

                  <AppText variant="body" weight="heavy" color={colors.forestGreenDark} style={styles.itemTotalPrice}>
                    ₹{itemTotal}
                  </AppText>
                </View>
              </View>
            </View>
          );
        })}
      </View>

      {/* Coupon / Promo Code Card */}
      <View style={styles.couponCard}>
        {appliedCoupon ? (
          <View style={styles.appliedCouponRow}>
            <View style={styles.couponInfo}>
              <View style={styles.appliedBadgeRow}>
                <AppIcon name="tag" size={16} color={colors.accent} />
                <AppText variant="body" weight="heavy" color={colors.primary} style={styles.couponCodeText}>
                  {appliedCoupon.code}
                </AppText>
                <View style={styles.savedPill}>
                  <AppText variant="tiny" weight="bold" color={colors.accent}>
                    SAVED ₹{discountAmount}
                  </AppText>
                </View>
              </View>
              <AppText variant="caption" color={colors.textSecondary}>
                {appliedCoupon.title || appliedCoupon.description}
              </AppText>
            </View>

            <Pressable onPress={removeCoupon} style={styles.removeCouponBtn} hitSlop={8}>
              <AppText variant="caption" weight="bold" color={colors.error}>
                Remove
              </AppText>
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={() => router.push('/coupon')}
            style={({ pressed }) => [
              styles.addCouponRow,
              pressed && { opacity: 0.8 },
            ]}
          >
            <View style={styles.couponIconCircle}>
              <AppIcon name="tag" size={16} color={colors.accent} />
            </View>
            <View style={styles.couponPromptCol}>
              <AppText variant="body" weight="bold" color={colors.primary}>
                Apply Coupon Code
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                Save up to ₹150 with Hyderabad launch offers
              </AppText>
            </View>
            <AppIcon name="chevron-right" size={16} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>

      {/* Aggregate Nutritional Summary (if supported) */}
      {nutrition.hasData && (
        <View style={styles.nutritionSummaryCard}>
          <AppText variant="caption" weight="heavy" color={colors.forestGreen} style={styles.nutritionTitle}>
            BASKET NUTRITIONAL TOTALS
          </AppText>
          <View style={styles.nutritionRow}>
            <View style={styles.nutritionCell}>
              <AppText variant="tiny" color={colors.textMuted}>
                CALORIES
              </AppText>
              <AppText variant="body" weight="heavy" color={colors.forestGreen}>
                {nutrition.calories} kcal
              </AppText>
            </View>
            <View style={styles.nutritionDivider} />
            <View style={styles.nutritionCell}>
              <AppText variant="tiny" color={colors.coral}>
                PROTEIN
              </AppText>
              <AppText variant="body" weight="heavy" color={colors.textPrimary}>
                {nutrition.protein}g
              </AppText>
            </View>
            <View style={styles.nutritionDivider} />
            <View style={styles.nutritionCell}>
              <AppText variant="tiny" color="#D97706">
                CARBS
              </AppText>
              <AppText variant="body" weight="heavy" color={colors.textPrimary}>
                {nutrition.carbs}g
              </AppText>
            </View>
            <View style={styles.nutritionDivider} />
            <View style={styles.nutritionCell}>
              <AppText variant="tiny" color={colors.sageGreenDark}>
                FATS
              </AppText>
              <AppText variant="body" weight="heavy" color={colors.textPrimary}>
                {nutrition.fats}g
              </AppText>
            </View>
          </View>
        </View>
      )}

      {/* Bill Breakdown Card */}
      <View style={styles.billCard}>
        <AppText variant="caption" weight="heavy" color={colors.textMuted} style={styles.billTitle}>
          BILLING BREAKDOWN (ESTIMATE)
        </AppText>

        <View style={styles.billRow}>
          <AppText variant="caption" color={colors.textPrimary}>
            Item Subtotal
          </AppText>
          <AppText variant="caption" weight="semibold" color={colors.textPrimary}>
            ₹{subtotal}
          </AppText>
        </View>

        {discountAmount > 0 && (
          <View style={styles.billRow}>
            <AppText variant="caption" color={colors.forestGreen}>
              Coupon Discount ({appliedCoupon?.code})
            </AppText>
            <AppText variant="caption" weight="bold" color={colors.forestGreen}>
              - ₹{discountAmount}
            </AppText>
          </View>
        )}

        <View style={styles.billRow}>
          <AppText variant="caption" color={colors.textPrimary}>
            Delivery Fee
          </AppText>
          <AppText
            variant="caption"
            weight="semibold"
            color={deliveryFee === 0 ? colors.forestGreen : colors.textPrimary}
          >
            {deliveryFee === 0 ? 'FREE (Launch Offer)' : `₹${deliveryFee}`}
          </AppText>
        </View>

        <View style={styles.billRow}>
          <AppText variant="caption" color={colors.textPrimary}>
            Eco-Packaging Fee
          </AppText>
          <AppText variant="caption" weight="semibold" color={colors.textPrimary}>
            ₹{packagingFee}
          </AppText>
        </View>

        <View style={styles.billRow}>
          <AppText variant="caption" color={colors.textPrimary}>
            Estimated Taxes (GST {Math.round((useCartStore.getState().billing?.gstRate ?? 0) * 1000) / 10}%)
          </AppText>
          <AppText variant="caption" weight="semibold" color={colors.textPrimary}>
            ₹{taxes}
          </AppText>
        </View>

        <View style={styles.billDivider} />

        <View style={styles.billTotalRow}>
          <AppText variant="body" weight="heavy" color={colors.forestGreenDark}>
            To Pay
          </AppText>
          <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
            ₹{grandTotal}
          </AppText>
        </View>

        <AppText variant="tiny" color={colors.textMuted} style={styles.demoDisclaimer}>
          ℹ️ Demo billing estimates shown. Final authoritative tax, packaging and delivery charges
          are calculated by the central Macra backend server at order dispatch.
        </AppText>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 110,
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
  kitchenBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sageGreenLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
  },
  kitchenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.forestGreen,
    marginRight: spacing.sm,
  },
  kitchenTextCol: {
    flex: 1,
  },
  onlineOnlyTag: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  itemsSection: {
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    marginBottom: spacing.sm,
  },
  itemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  itemMainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  cartDishThumb: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    marginRight: spacing.sm,
    backgroundColor: '#F1F5F9',
  },
  dietaryBox: {
    width: 14,
    height: 14,
    borderWidth: 1.5,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    marginTop: 4,
  },
  dietaryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  itemInfoCol: {
    flex: 1,
  },
  customizationsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 4,
  },
  customChip: {
    backgroundColor: colors.sageGreenLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  editCustomBtn: {
    marginTop: 6,
  },
  itemActionCol: {
    alignItems: 'flex-end',
    marginLeft: spacing.sm,
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sageGreenLight,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.forestGreen,
    height: 32,
    paddingHorizontal: 4,
  },
  stepperBtn: {
    width: 26,
    height: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperCount: {
    minWidth: 18,
    textAlign: 'center',
  },
  itemTotalPrice: {
    marginTop: spacing.xs,
  },
  couponCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  addCouponRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  couponIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  couponPromptCol: {
    flex: 1,
  },
  appliedCouponRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  couponInfo: {
    flex: 1,
  },
  appliedBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  couponCodeText: {
    marginHorizontal: 4,
  },
  savedPill: {
    backgroundColor: colors.sageGreenLight,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.xs,
  },
  removeCouponBtn: {
    padding: spacing.xs,
  },
  nutritionSummaryCard: {
    backgroundColor: colors.warmIvory,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  nutritionTitle: {
    marginBottom: spacing.sm,
  },
  nutritionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  nutritionCell: {
    alignItems: 'center',
    flex: 1,
  },
  nutritionDivider: {
    width: 1,
    height: '70%',
    backgroundColor: colors.border,
    alignSelf: 'center',
  },
  billCard: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    padding: spacing.cardPadding,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  billTitle: {
    marginBottom: spacing.md,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  billDivider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.sm,
  },
  billTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  demoDisclaimer: {
    marginTop: spacing.sm,
    lineHeight: 16,
  },
  footerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  footerPriceCol: {
    justifyContent: 'center',
    marginRight: 12,
  },
  footerLabel: {
    fontSize: 10,
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  footerAmount: {
    fontSize: 24,
    lineHeight: 28,
  },
  checkoutBtn: {
    flex: 1,
    maxWidth: 220,
    height: 52,
  },
});
