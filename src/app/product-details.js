/**
 * Macra Food — Product Details Screen (Screen 5)
 * In-depth meal breakdown: macro cards, ingredients, allergen transparency,
 * customization trigger, quantity selector, and Add to Cart.
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable, ScrollView, Image } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  PriceText,
  AppIcon,
  PrimaryButton,
  LoadingIndicator,
  EmptyState,
} from '../components';
import { ProductDetailSkeleton } from '../components/common/Skeletons';
import catalogueRepository from '../repositories/catalogueRepository';
import useCustomerStore from '../store/useCustomerStore';
import useCartStore from '../store/useCartStore';

export default function ProductDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { customer, isAuthenticated, assignedKitchen, favouriteIds, toggleFavourite } = useCustomerStore();
  const { addItem, getItemQuantity, cartKitchenId } = useCartStore();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [addedNotice, setAddedNotice] = useState(false);

  const activeKitchenId = params.kitchenId || assignedKitchen?.id || cartKitchenId || null;

  useEffect(() => {
    if (params.id) {
      loadProduct(params.id);
    } else {
      setLoading(false);
    }
  }, [params.id, activeKitchenId]);

  const loadProduct = async (id) => {
    try {
      setLoading(true);
      const res = await catalogueRepository.getProductById(id, activeKitchenId);
      if (res?.success && res?.product) {
        setProduct(res.product);
      }
    } catch (_) {
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (!product) return;
    if (product.isCustomizable) {
      router.push({
        pathname: '/product-customization',
        params: { id: product.id },
      });
      return;
    }

    addItem(product, quantity, activeKitchenId);
    router.push('/cart');
  };

  const isFav = product ? favouriteIds.includes(product.id) : false;

  if (loading) {
    return (
      <ScreenContainer safeArea>
        <ProductDetailSkeleton />
      </ScreenContainer>
    );
  }

  if (!product) {
    return (
      <ScreenContainer safeArea contentContainerStyle={styles.centerContainer}>
        <EmptyState
          title="Dish Not Found"
          description="This meal may no longer be available in the current catalogue."
          actionLabel="Back to Menu"
          onAction={() => router.replace('/home')}
        />
      </ScreenContainer>
    );
  }

  const showNutritionalInfo =
    product.hasNutritionalInfo !== false &&
    product.calories != null &&
    (product.protein != null || product.carbs != null || product.fats != null);

  const isAvailable = product.isAvailable !== false;

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.scrollContent}
      header={
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
            style={styles.headerBtn}
            hitSlop={8}
            accessibilityLabel="Go back"
          >
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>

          <View style={styles.headerRightRow}>
            <Pressable
              onPress={() => toggleFavourite(product.id)}
              style={styles.headerBtn}
              hitSlop={8}
              accessibilityLabel={isFav ? 'Remove favourite' : 'Add favourite'}
            >
              <AppIcon
                name="heart"
                size={18}
                color={isFav ? colors.accent : colors.textMuted}
                fill={isFav ? colors.accent : 'none'}
              />
            </Pressable>

            <Pressable
              onPress={() => router.push('/cart')}
              style={styles.headerBtn}
              hitSlop={8}
              accessibilityLabel="Shopping basket"
            >
              <AppIcon name="shopping-bag" size={18} color={colors.primary} />
            </Pressable>
          </View>
        </View>
      }
      footer={
        <View style={styles.footerBar}>
          {isAvailable ? (
            <View style={styles.footerRow}>
              {/* Quantity Stepper */}
              {!product.isCustomizable && (
                <View style={styles.stepperWrap}>
                  <Pressable
                    onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                    style={styles.stepBtn}
                  >
                    <AppText variant="bodyLarge" weight="bold" color={colors.forestGreen}>
                      -
                    </AppText>
                  </Pressable>
                  <AppText variant="body" weight="bold" color={colors.forestGreen} style={styles.stepQty}>
                    {quantity}
                  </AppText>
                  <Pressable
                    onPress={() => setQuantity((q) => q + 1)}
                    style={styles.stepBtn}
                  >
                    <AppText variant="bodyLarge" weight="bold" color={colors.forestGreen}>
                      +
                    </AppText>
                  </Pressable>
                </View>
              )}

              {/* Add to Cart / Customize CTA */}
              <PrimaryButton
                title={
                  product.isCustomizable
                    ? 'Customize Meal'
                    : `Add to Basket • ₹${product.price * quantity}`
                }
                icon={product.isCustomizable ? <AppIcon name="arrow-right" size={16} color={colors.surface} /> : undefined}
                onPress={handleAddToCart}
                size="large"
                style={styles.addBtn}
              />
            </View>
          ) : (
            <View style={styles.soldOutFooter}>
              <AppText variant="body" weight="bold" color={colors.error}>
                Currently Sold Out at {assignedKitchen?.hubName || assignedKitchen?.name || product.availability?.kitchenName || 'this Hub'}
              </AppText>
            </View>
          )}

          {addedNotice && (
            <View style={styles.addedNoticePill}>
              <AppIcon name="check" size={12} color="#FFFFFF" />
              <AppText variant="tiny" weight="bold" color="#FFFFFF" style={{ marginLeft: 4 }}>
                Added to basket!
              </AppText>
            </View>
          )}
        </View>
      }
    >
      {/* Hero Dish Visual Banner */}
      <View style={styles.heroVisualCard}>
        {(product.image || product.imageUrl) ? (
          <Image
            source={{ uri: product.image || product.imageUrl }}
            style={styles.heroDishImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.heroPlaceholder}>
            <AppIcon
              name={
                product.categoryId === 'cat_bowls'
                  ? 'sparkles'
                  : product.categoryId === 'cat_keto'
                  ? 'award'
                  : product.categoryId === 'cat_plates'
                  ? 'package'
                  : 'zap'
              }
              size={48}
              color={colors.accent}
            />
          </View>
        )}

        {/* Floating Badges */}
        <View style={styles.heroBadgeRow}>
          <View
            style={[
              styles.dietaryBadge,
              { borderColor: product.isVeg ? colors.veg : colors.nonVeg },
            ]}
          >
            <View
              style={[
                styles.dietaryDot,
                { backgroundColor: product.isVeg ? colors.veg : colors.nonVeg },
              ]}
            />
            <AppText variant="tiny" weight="bold" color={product.isVeg ? colors.veg : colors.nonVeg}>
              {product.isVeg ? 'PURE VEG' : 'NON-VEG'}
            </AppText>
          </View>

          {product.tag && (
            <View style={styles.tagBadge}>
              <AppText variant="tiny" weight="bold" color={colors.coral}>
                {product.tag.toUpperCase()}
              </AppText>
            </View>
          )}
        </View>
      </View>

      {/* Main Info */}
      <View style={styles.mainInfoSection}>
        <View style={styles.titlePriceRow}>
          <AppText variant="title1" weight="heavy" color={colors.textPrimary} style={styles.dishTitle}>
            {product.name}
          </AppText>
          <PriceText amount={product.price} variant="title1" weight="heavy" color={colors.textPrimary} />
        </View>

        <AppText variant="body" color={colors.textSecondary} style={styles.dishDescription}>
          {product.description}
        </AppText>

        {/* Assigned Kitchen Source Badge */}
        <View style={styles.kitchenSourceBadge}>
          <View style={styles.kitchenDot} />
          <AppText variant="caption" color={colors.textSecondary}>
            Cooked fresh at{' '}
            <AppText variant="caption" weight="bold" color={colors.forestGreen}>
              {assignedKitchen?.name || product.availability?.kitchenName || 'Macra Kitchen'}
            </AppText>
          </AppText>
        </View>
      </View>

      {/* Macra Nutrition Metrics Section (Only if supported) */}
      {showNutritionalInfo && (
        <View style={styles.nutritionCard}>
          <AppText variant="caption" weight="heavy" color={colors.forestGreen} style={styles.nutritionHeader}>
            NUTRITION BREAKDOWN
          </AppText>

          <View style={styles.macroGrid}>
            <View style={styles.macroCell}>
              <AppText variant="tiny" weight="bold" color={colors.textMuted}>
                CALORIES
              </AppText>
              <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
                {product.calories}
              </AppText>
              <AppText variant="tiny" color={colors.textMuted}>
                kcal
              </AppText>
            </View>

            <View style={styles.macroCell}>
              <AppText variant="tiny" weight="bold" color={colors.coral}>
                PROTEIN
              </AppText>
              <AppText variant="title2" weight="heavy" color={colors.coral}>
                {product.protein}g
              </AppText>
              <AppText variant="tiny" color={colors.textMuted}>
                Lean protein
              </AppText>
            </View>

            <View style={styles.macroCell}>
              <AppText variant="tiny" weight="bold" color="#D97706">
                CARBS
              </AppText>
              <AppText variant="title2" weight="heavy" color="#D97706">
                {product.carbs}g
              </AppText>
              <AppText variant="tiny" color={colors.textMuted}>
                Complex carbs
              </AppText>
            </View>

            <View style={styles.macroCell}>
              <AppText variant="tiny" weight="bold" color={colors.forestGreen}>
                FATS
              </AppText>
              <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
                {product.fats ?? product.fat ?? 0}g
              </AppText>
              <AppText variant="tiny" color={colors.textMuted}>
                Healthy fats
              </AppText>
            </View>
          </View>
        </View>
      )}

      {/* Customization Teaser Card (if customizable) */}
      {product.isCustomizable && (
        <Pressable
          onPress={() =>
            router.push({
              pathname: '/product-customization',
              params: { id: product.id },
            })
          }
          style={styles.customizationTeaserCard}
        >
          <View style={styles.teaserLeft}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <AppIcon name="edit" size={16} color={colors.primary} />
              <AppText variant="body" weight="bold" color={colors.primary}>
                Customise this Meal
              </AppText>
            </View>
            <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
              Choose bases, extra protein cuts, and artisan dressings
            </AppText>
          </View>
          <AppIcon name="chevron-right" size={18} color={colors.textSecondary} />
        </Pressable>
      )}

      {/* Ingredients List (if supported) */}
      {product.ingredients && product.ingredients.length > 0 && (
        <View style={styles.sectionCard}>
          <AppText variant="caption" weight="heavy" color={colors.primary} style={styles.sectionTitle}>
            CHEF INGREDIENTS
          </AppText>
          <View style={styles.ingredientChipsRow}>
            {product.ingredients.map((ing, idx) => {
              const label =
                typeof ing === 'string'
                  ? ing
                  : [ing?.name, ing?.quantity ? `${ing.quantity}${ing.unit ? ` ${ing.unit}` : ''}` : '']
                      .filter(Boolean)
                      .join(' · ');
              if (!label) return null;
              return (
                <View key={`${label}-${idx}`} style={styles.ingChip}>
                  <AppText variant="tiny" weight="medium" color={colors.primary}>
                    {label}
                  </AppText>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* Allergen Transparency (if supported) */}
      {product.allergens && product.allergens.length > 0 && (
        <View style={styles.allergenCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <AppIcon name="alert" size={14} color="#92400E" />
            <AppText variant="caption" weight="bold" color="#92400E" style={styles.allergenHeader}>
              ALLERGEN INFORMATION
            </AppText>
          </View>
          <AppText variant="caption" color={colors.textPrimary}>
            {product.allergens.join(', ')}
          </AppText>
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 120,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerRightRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  heroVisualCard: {
    height: 250,
    backgroundColor: colors.sageGreenLight,
    borderRadius: radius.xl,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
    overflow: 'hidden',
  },
  heroDishImage: {
    width: '100%',
    height: '100%',
  },
  heroPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroEmoji: {
    fontSize: 72, // typography-allow
  },
  heroBadgeRow: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dietaryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  dietaryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  tagBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  mainInfoSection: {
    marginBottom: spacing.lg,
  },
  titlePriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  dishTitle: {
    flex: 1,
    marginRight: spacing.md,
  },
  dishDescription: {
    marginBottom: spacing.md,
  },
  kitchenSourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sageGreenLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.md,
  },
  kitchenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.forestGreen,
    marginRight: spacing.xs + 2,
  },
  nutritionCard: {
    backgroundColor: colors.warmIvory,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.lg,
  },
  nutritionHeader: {
    marginBottom: spacing.sm,
  },
  macroGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  macroCell: {
    alignItems: 'center',
    flex: 1,
  },
  customizationTeaserCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.sageGreenLight,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.forestGreen,
    marginBottom: spacing.lg,
  },
  teaserLeft: {
    flex: 1,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
  },
  ingredientChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  ingChip: {
    backgroundColor: colors.sageGreenLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  allergenCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#FCD34D',
    marginBottom: spacing.lg,
  },
  allergenHeader: {
    marginBottom: 4,
  },
  footerBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    position: 'relative',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sageGreenLight,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.forestGreen,
    height: 48,
    paddingHorizontal: spacing.xs,
  },
  stepBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepQty: {
    minWidth: 24,
    textAlign: 'center',
  },
  addBtn: {
    flex: 1,
  },
  soldOutFooter: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  addedNoticePill: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'absolute',
    top: -30,
    alignSelf: 'center',
    backgroundColor: colors.forestGreen,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
});

