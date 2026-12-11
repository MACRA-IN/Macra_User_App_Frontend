/**
 * Macra Food — Favourites Screen (Screen 7)
 * Quick-access showcase of customer's saved favorite meals for frictionless reordering.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
  ProductCard,
  LoadingIndicator,
  EmptyState,
  StaggerItem,
} from '../components';
import { ListScreenSkeleton } from '../components/common/Skeletons';
import { useResponsive } from '../hooks/useResponsive';
import catalogueRepository from '../repositories/catalogueRepository';
import useCustomerStore from '../store/useCustomerStore';
import useCartStore from '../store/useCartStore';

export default function FavouritesScreen() {
  const router = useRouter();
  const { isDesktop, gridColumns } = useResponsive();
  const { assignedKitchen, favouriteIds, toggleFavourite, isVegOnly } = useCustomerStore();
  const {
    addItem,
    decrementItem,
    getItemQuantity,
    getItemCount,
    getSubtotal,
  } = useCartStore();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const activeKitchenId = assignedKitchen?.id || null;
  const totalCartCount = getItemCount();
  const cartSubtotal = getSubtotal();

  const displayedProducts = isVegOnly ? products.filter((p) => p.isVeg) : products;

  const loadFavourites = useCallback(async () => {
    try {
      setLoading(true);
      const res = await catalogueRepository.getFavourites(favouriteIds, activeKitchenId);
      if (res.success) {
        setProducts(res.products);
      }
    } finally {
      setLoading(false);
    }
  }, [favouriteIds, activeKitchenId]);

  useEffect(() => {
    loadFavourites();
  }, [loadFavourites]);

  const handleProductPress = (product) => {
    router.push({
      pathname: '/product-details',
      params: { id: product.id },
    });
  };

  const handleAddToCart = (product) => {
    if (product.isCustomizable) {
      router.push({
        pathname: '/product-customization',
        params: { id: product.id },
      });
    } else {
      addItem(product, 1, activeKitchenId);
    }
  };

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.container}
      header={
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
            style={styles.backBtn}
            hitSlop={8}
            accessibilityLabel="Go back"
          >
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.headerTitles}>
            <AppText variant="title2" weight="heavy" color={colors.primary}>
              Favourites
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Quick reorder your go-to clean meals
            </AppText>
          </View>
        </View>
      }
      footer={
        totalCartCount > 0 ? (
          <View style={styles.floatingCartContainer}>
            <Pressable
              onPress={() => router.push('/cart')}
              style={styles.floatingCartBar}
            >
              <View style={styles.cartBarLeft}>
                <View style={styles.cartCountPill}>
                  <AppText variant="tiny" weight="heavy" color={colors.forestGreen}>
                    {totalCartCount}
                  </AppText>
                </View>
                <AppText variant="caption" weight="bold" color="#FFFFFF">
                  View Basket • ₹{cartSubtotal}
                </AppText>
              </View>
              <AppIcon name="arrow-right" size={16} color="#FFFFFF" style={styles.cartArrow} />
            </Pressable>
          </View>
        ) : null
      }
    >
      {/* Kitchen Hub Context */}
      <View style={styles.kitchenBar}>
        <View style={styles.kitchenDot} />
        <AppText variant="tiny" color={colors.textMuted}>
          Dishes prepared fresh at{' '}
          <AppText variant="tiny" weight="bold" color={colors.forestGreen}>
            {assignedKitchen?.name || 'Macra kitchen'}
          </AppText>
        </AppText>
      </View>

      {/* Favourites List */}
      {loading ? (
        <ListScreenSkeleton rows={4} />
      ) : displayedProducts.length > 0 ? (
        <View style={styles.list}>
          <AppText variant="caption" color={colors.textSecondary} style={styles.countText}>
            {displayedProducts.length} saved meal(s){isVegOnly ? ' (Pure Veg)' : ''}
          </AppText>

          <View style={styles.dishesGrid}>
            {displayedProducts.map((product, idx) => (
              <StaggerItem
                key={product.id}
                index={idx}
                style={[
                  styles.gridItem,
                  gridColumns === 4 && styles.gridItem4Col,
                  gridColumns === 3 && styles.gridItem3Col,
                  gridColumns === 2 && styles.gridItem2Col,
                ]}
              >
                <ProductCard
                  product={product}
                  onPress={() => handleProductPress(product)}
                  onAddToCart={() => handleAddToCart(product)}
                  quantityInCart={getItemQuantity(product.id)}
                  onIncrement={() => addItem(product, 1, activeKitchenId)}
                  onDecrement={() => decrementItem(product.id)}
                  isFavourite={true}
                  onToggleFavourite={toggleFavourite}
                />
              </StaggerItem>
            ))}
          </View>
        </View>
      ) : (
        <EmptyState
          title="No Favourites Saved Yet"
          description="Tap the heart icon on any meal card to save it here for instant one-tap reordering."
          actionLabel="Explore Menu Catalogue"
          onAction={() => router.push('/catalogue')}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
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
    marginRight: spacing.md,
  },
  headerTitles: {
    flex: 1,
  },
  kitchenBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sageGreenLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    marginBottom: spacing.md,
  },
  kitchenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.forestGreen,
    marginRight: spacing.xs + 2,
  },
  list: {
    marginTop: spacing.xs,
  },
  dishesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -spacing.xs,
  },
  gridItem: {
    width: '100%',
    paddingHorizontal: spacing.xs,
  },
  gridItem2Col: {
    width: '50%',
  },
  gridItem3Col: {
    width: '33.333%',
  },
  gridItem4Col: {
    width: '25%',
  },
  countText: {
    marginBottom: spacing.sm,
  },
  loader: {
    marginVertical: spacing.xxl,
  },
  floatingCartContainer: {
    position: 'absolute',
    bottom: spacing.lg,
    left: spacing.lg,
    right: spacing.lg,
  },
  floatingCartBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.forestGreen,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    ...shadows.card,
  },
  cartBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartCountPill: {
    backgroundColor: colors.sageGreenLight,
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  cartArrow: {
    fontWeight: 'bold',
  },
});

