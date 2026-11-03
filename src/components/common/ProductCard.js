/**
 * ProductCard - Menu item display card for Macra meals
 * Showcases chef-prepared meals, calculated macros (Protein, Carbs, Fats, KCal),
 * pricing, dietary indicators, and inline Add to Cart controls.
 * Contemporary Premium styling with AppIcon vector glyphs and responsive polish.
 */

import React, { useRef, useState } from 'react';
import { View, StyleSheet, Pressable, Animated, Platform, Image } from 'react-native';
import colors from '../../theme/colors';
import radius from '../../theme/radius';
import spacing from '../../theme/spacing';
import shadows from '../../theme/shadows';
import AppText from './AppText';
import AppIcon from './AppIcon';
import { scalePop } from '../../theme/motion';

export default function ProductCard({
  product,
  onPress,
  onAddToCart,
  quantityInCart = 0,
  onIncrement,
  onDecrement,
  isFavourite = false,
  onToggleFavourite,
  style,
}) {
  if (!product) return null;

  const {
    id,
    name,
    description,
    price,
    calories,
    protein,
    carbs,
    fats,
    isVeg = true,
    tag,
    hasNutritionalInfo = true,
    isAvailable = true,
    isCustomizable = false,
    image,
    imageUrl,
  } = product;

  const dishImageUri = image || imageUrl;

  const showNutritionalInfo =
    hasNutritionalInfo !== false &&
    calories != null &&
    (protein != null || carbs != null || fats != null);

  const favScale = useRef(new Animated.Value(1)).current;
  const btnScale = useRef(new Animated.Value(1)).current;
  const [isHovered, setIsHovered] = useState(false);

  const handleFavPress = () => {
    scalePop(favScale);
    if (onToggleFavourite) onToggleFavourite(id);
  };

  const handleAddPress = () => {
    scalePop(btnScale);
    if (onAddToCart) onAddToCart(product);
  };

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => Platform.OS === 'web' && setIsHovered(true)}
      onHoverOut={() => Platform.OS === 'web' && setIsHovered(false)}
      style={({ pressed }) => [
        styles.card,
        !isAvailable && styles.cardUnavailable,
        isHovered && styles.cardHover,
        { opacity: pressed && onPress ? 0.95 : 1 },
        style,
      ]}
    >
      <View style={styles.cardBody}>
        {/* Dish Visual Showcase with Badges Overlay, or standard topRow fallback */}
      {dishImageUri ? (
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: dishImageUri }}
            style={[
              styles.dishImage,
              Platform.OS === 'web' && isHovered && styles.dishImageHover,
            ]}
            resizeMode="cover"
          />
          <View style={styles.imageBadgesOverlay}>
            <View style={styles.dietaryOverlayPill}>
              <View
                style={[
                  styles.dietaryBox,
                  { borderColor: isVeg ? colors.veg : colors.nonVeg, marginRight: 3 },
                ]}
              >
                <View
                  style={[
                    styles.dietaryDot,
                    { backgroundColor: isVeg ? colors.veg : colors.nonVeg },
                  ]}
                />
              </View>
              <AppText variant="tiny" weight="bold" color={isVeg ? colors.veg : colors.nonVeg} style={styles.dietaryLabel}>
                {isVeg ? 'VEG' : 'NON-VEG'}
              </AppText>
            </View>

            <View style={styles.imageTopRightActions}>
              {onToggleFavourite && (
                <Animated.View style={{ transform: [{ scale: favScale }] }}>
                  <Pressable
                    onPress={handleFavPress}
                    hitSlop={8}
                    style={styles.imageFavButton}
                    accessibilityLabel={isFavourite ? 'Remove favourite' : 'Add favourite'}
                  >
                    <AppIcon
                      name="heart"
                      size={12}
                      color={isFavourite ? colors.accent : '#475569'}
                      fill={isFavourite ? colors.accent : 'none'}
                    />
                  </Pressable>
                </Animated.View>
              )}

              {tag && (
                <View style={styles.imageTagBadge}>
                  <AppText variant="tiny" weight="bold" color={colors.accent} numberOfLines={1} style={styles.imageTagText}>
                    {tag.toUpperCase()}
                  </AppText>
                </View>
              )}
            </View>
          </View>
        </View>
      ) : (
        /* Fallback Top Header when no image provided */
        <View style={styles.topRow}>
          <View style={styles.dietaryRow}>
            <View
              style={[
                styles.dietaryBox,
                { borderColor: isVeg ? colors.veg : colors.nonVeg, marginRight: 4 },
              ]}
            >
              <View
                style={[
                  styles.dietaryDot,
                  { backgroundColor: isVeg ? colors.veg : colors.nonVeg },
                ]}
              />
            </View>
            <AppText variant="tiny" weight="semibold" color={colors.textSecondary} style={styles.dietaryLabel}>
              {isVeg ? 'VEG' : 'NON-VEG'}
            </AppText>
          </View>

          <View style={styles.topRightActions}>
            {onToggleFavourite && (
              <Animated.View style={{ transform: [{ scale: favScale }] }}>
                <Pressable
                  onPress={handleFavPress}
                  hitSlop={8}
                  style={styles.favButton}
                  accessibilityLabel={isFavourite ? 'Remove favourite' : 'Add favourite'}
                >
                  <AppIcon
                    name="heart"
                    size={15}
                    color={isFavourite ? colors.accent : '#475569'}
                    fill={isFavourite ? colors.accent : 'none'}
                  />
                </Pressable>
              </Animated.View>
            )}

            {tag && (
              <View style={styles.tagBadge}>
                <AppText variant="tiny" weight="bold" color={colors.accent} numberOfLines={1} style={styles.imageTagText}>
                  {tag.toUpperCase()}
                </AppText>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Main Details */}
      <View style={styles.contentSection}>
        <View style={styles.titleRow}>
          <AppText variant="bodySmall" weight="bold" color={colors.textPrimary} numberOfLines={2} style={styles.titleText}>
            {name}
          </AppText>
          {!isAvailable && (
            <View style={styles.soldOutBadge}>
              <AppText variant="tiny" weight="bold" color={colors.error}>
                SOLD OUT
              </AppText>
            </View>
          )}
        </View>

        {description ? (
          <AppText
            variant="tiny"
            color={colors.textSecondary}
            numberOfLines={1}
            style={styles.description}
          >
            {description}
          </AppText>
        ) : null}
      </View>

      {/* Macra Nutrition Metrics Pill (Rendered only when supported by approved catalogue) */}
      {showNutritionalInfo ? (
        <View style={styles.macroContainer}>
          <View style={styles.macroItem}>
            <AppText variant="tiny" weight="medium" color={colors.textMuted} style={styles.macroLabel}>
              CAL
            </AppText>
            <AppText variant="tiny" weight="bold" color={colors.textPrimary} style={styles.macroVal}>
              {calories}
            </AppText>
          </View>

          <View style={styles.macroDivider} />

          <View style={styles.macroItem}>
            <AppText variant="tiny" weight="medium" color={colors.accent} style={styles.macroLabel}>
              PRO
            </AppText>
            <AppText variant="tiny" weight="bold" color={colors.textPrimary} style={styles.macroVal}>
              {protein}g
            </AppText>
          </View>

          <View style={styles.macroDivider} />

          <View style={styles.macroItem}>
            <AppText variant="tiny" weight="medium" color={colors.secondary} style={styles.macroLabel}>
              CARB
            </AppText>
            <AppText variant="tiny" weight="bold" color={colors.textPrimary} style={styles.macroVal}>
              {carbs}g
            </AppText>
          </View>

          <View style={styles.macroDivider} />

          <View style={styles.macroItem}>
            <AppText variant="tiny" weight="medium" color={colors.textSecondary} style={styles.macroLabel}>
              FAT
            </AppText>
            <AppText variant="tiny" weight="bold" color={colors.textPrimary} style={styles.macroVal}>
              {fats}g
            </AppText>
          </View>
        </View>
      ) : null}
      </View>

      {/* Price & Action Section */}
      <View style={styles.footerRow}>
        <View style={styles.priceCol}>
          <AppText variant="tiny" color={colors.textMuted} style={styles.priceLabel}>
            Price
          </AppText>
          <AppText variant="body" weight="heavy" color={colors.textPrimary} style={styles.priceText}>
            ₹{price}
          </AppText>
        </View>

        <View style={styles.actionCol}>
          {!isAvailable ? (
            <View style={styles.unavailableBtn}>
              <AppText variant="tiny" weight="bold" color={colors.textMuted} style={{ fontSize: 9 }}>
                N/A
              </AppText>
            </View>
          ) : quantityInCart > 0 ? (
            <View style={styles.stepperContainer}>
              <Pressable
                onPress={() => onDecrement && onDecrement(id)}
                style={({ pressed }) => [
                  styles.stepperButton,
                  { opacity: pressed ? 0.6 : 1, transform: [{ scale: pressed ? 0.92 : 1 }] },
                ]}
                hitSlop={8}
                accessibilityLabel="Decrease quantity"
              >
                <AppIcon name="minus" size={11} color={colors.forest} />
              </Pressable>

              <AppText
                variant="bodySmall"
                weight="heavy"
                color={colors.forest}
                style={styles.quantityText}
              >
                {quantityInCart}
              </AppText>

              <Pressable
                onPress={() => onIncrement && onIncrement(product)}
                style={({ pressed }) => [
                  styles.stepperButton,
                  { opacity: pressed ? 0.6 : 1, transform: [{ scale: pressed ? 0.92 : 1 }] },
                ]}
                hitSlop={8}
                accessibilityLabel="Increase quantity"
              >
                <AppIcon name="plus" size={11} color={colors.forest} />
              </Pressable>
            </View>
          ) : (
            <Animated.View style={{ transform: [{ scale: btnScale }] }}>
              <Pressable
                onPress={handleAddPress}
                style={({ pressed }) => [
                  styles.addButton,
                  {
                    opacity: pressed ? 0.88 : 1,
                    transform: [{ scale: pressed ? 0.96 : 1 }],
                  },
                ]}
                accessibilityLabel="Add to cart"
              >
                <AppText variant="caption" weight="heavy" color="#FFFFFF" style={styles.addBtnText}>
                  Add +
                </AppText>
              </Pressable>
            </Animated.View>
          )}

          {isCustomizable && isAvailable && (
            <AppText variant="tiny" color={colors.textMuted} align="center" style={styles.customizableNotice}>
              Customisable
            </AppText>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 8,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    flex: 1,
    justifyContent: 'space-between',
    width: '100%',
    ...shadows.card,
    ...Platform.select({
      web: {
        transition: 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.2s ease',
      },
    }),
  },
  cardBody: {
    flex: 1,
    width: '100%',
  },
  cardHover: {
    borderColor: 'rgba(217, 119, 6, 0.35)',
    transform: [{ translateY: -3 }],
    ...shadows.elevated,
  },
  cardUnavailable: {
    opacity: 0.7,
    backgroundColor: '#FAFAFA',
  },
  imageContainer: {
    height: 120,
    width: '100%',
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F1F5F9',
    marginBottom: 6,
  },
  dishImage: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
  },
  dishImageHover: {
    transform: [{ scale: 1.04 }],
  },
  imageBadgesOverlay: {
    position: 'absolute',
    top: 5,
    left: 5,
    right: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    zIndex: 2,
  },
  dietaryOverlayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 4,
    paddingVertical: 1.5,
    borderRadius: 4,
    ...shadows.card,
  },
  imageTopRightActions: {
    alignItems: 'flex-end',
    gap: 3,
  },
  imageFavButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.5,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    ...shadows.card,
  },
  imageTagBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 4,
    paddingVertical: 1.5,
    borderRadius: 4,
    borderWidth: 0.8,
    borderColor: 'rgba(217, 119, 6, 0.35)',
    maxWidth: 78,
    ...shadows.card,
  },
  imageTagText: {
    fontSize: 7.5,
    lineHeight: 9,
    letterSpacing: 0.2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  favButton: {
    padding: 3,
  },
  dietaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dietaryBox: {
    width: 10,
    height: 10,
    borderWidth: 1.2,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dietaryDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  dietaryLabel: {
    fontSize: 7.5,
    lineHeight: 9.5,
    letterSpacing: 0.2,
  },
  tagBadge: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(217, 119, 6, 0.2)',
  },
  contentSection: {
    marginTop: 2,
    marginBottom: 4,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 15,
    minHeight: 28,
  },
  soldOutBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 2,
    marginLeft: 4,
  },
  actionCol: {
    alignItems: 'flex-end',
  },
  unavailableBtn: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  customizableNotice: {
    marginTop: 2,
    fontSize: 8.5,
    lineHeight: 10,
  },
  description: {
    marginTop: 2,
    fontSize: 9.5,
    lineHeight: 12,
  },
  macroContainer: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: 6,
    paddingVertical: 2.5,
    paddingHorizontal: 3,
    marginVertical: 4,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  macroItem: {
    alignItems: 'center',
    flex: 1,
  },
  macroLabel: {
    fontSize: 7.5,
    lineHeight: 9,
    letterSpacing: 0.2,
  },
  macroVal: {
    fontSize: 9.5,
    lineHeight: 11,
  },
  macroDivider: {
    width: 1,
    height: '70%',
    backgroundColor: colors.borderLight,
    alignSelf: 'center',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 3,
  },
  priceCol: {
    justifyContent: 'center',
  },
  priceLabel: {
    fontSize: 8.5,
    lineHeight: 10,
  },
  priceText: {
    fontSize: 15,
    lineHeight: 18,
  },
  addButton: {
    backgroundColor: colors.forest,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.subtle,
  },
  addBtnText: {
    letterSpacing: 0,
    fontSize: 11,
    fontWeight: '700',
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.softGreen,
    borderRadius: radius.pill,
    width: 68,
    height: 28,
    paddingHorizontal: 3,
  },
  stepperButton: {
    paddingHorizontal: 2,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.forest,
    minWidth: 14,
    textAlign: 'center',
  },
});
