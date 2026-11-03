/**
 * Macra Food — Product Catalogue Screen (Screen 4)
 * Comprehensive menu catalogue with category tabs, dietary filter, sorting,
 * pagination/lazy-loading, and live cart synchronization.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, Pressable, ScrollView, RefreshControl } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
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
import catalogueRepository from '../repositories/catalogueRepository';
import useCustomerStore from '../store/useCustomerStore';
import useCartStore from '../store/useCartStore';
import useResponsive from '../hooks/useResponsive';

const SORT_OPTIONS = [
  { id: 'default', label: 'Recommended' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
  { id: 'calories_asc', label: 'Calories: Low to High' },
];

export default function CatalogueScreen() {
  const router = useRouter();
  const { gridColumns } = useResponsive();
  const params = useLocalSearchParams();
  const { customer, isAuthenticated, assignedKitchen, favouriteIds, toggleFavourite, isVegOnly, toggleVegOnly } = useCustomerStore();
  const {
    addItem,
    decrementItem,
    getItemQuantity,
    getItemCount,
    getSubtotal,
  } = useCartStore();

  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(params.categoryId || 'cat_all');
  const [selectedDiet, setSelectedDiet] = useState('all'); // 'all' | 'veg' | 'nonveg'
  const [selectedSort, setSelectedSort] = useState('default');
  const [showSortMenu, setShowSortMenu] = useState(false);

  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const activeKitchenId = assignedKitchen?.id || 'kitchen_hyd_01';
  const totalCartCount = getItemCount();
  const cartSubtotal = getSubtotal();

  // Load Categories once
  useEffect(() => {
    catalogueRepository.getCategories().then((res) => {
      if (res.success) setCategories(res.categories);
    });
  }, []);

  // Update category when route param changes
  useEffect(() => {
    if (params.categoryId && params.categoryId !== selectedCategory) {
      setSelectedCategory(params.categoryId);
    }
  }, [params.categoryId]);

  const fetchCatalogue = useCallback(
    async (pageNum = 1, append = false) => {
      try {
        if (!append) setLoading(true);
        setError(null);

        const effectiveDiet = isVegOnly ? 'veg' : selectedDiet;
        const isVeg =
          effectiveDiet === 'veg' ? true : effectiveDiet === 'nonveg' ? false : null;

        const res = await catalogueRepository.getProducts({
          categoryId: selectedCategory,
          isVeg,
          kitchenId: activeKitchenId,
          sortBy: selectedSort,
          page: pageNum,
          limit: 10,
        });

        if (res.success) {
          if (append) {
            setProducts((prev) => [...prev, ...res.products]);
          } else {
            setProducts(res.products);
          }
          setTotalCount(res.totalCount);
          setHasMore(res.hasMore);
          setPage(pageNum);
        }
      } catch (err) {
        setError(err.message || 'Failed to load catalogue dishes.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [selectedCategory, selectedDiet, selectedSort, activeKitchenId, isVegOnly]
  );

  useEffect(() => {
    fetchCatalogue(1, false);
  }, [fetchCatalogue]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchCatalogue(1, false);
  };

  const handleLoadMore = () => {
    if (!loadingMore && hasMore) {
      setLoadingMore(true);
      fetchCatalogue(page + 1, true);
    }
  };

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
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.forestGreen}
        />
      }
      header={
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
            style={styles.backBtn}
            hitSlop={8}
          >
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.headerTitles}>
            <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
              Macra Catalogue
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Fresh batches from {assignedKitchen?.hubName || 'Madhapur Hub'}
            </AppText>
          </View>
          <Pressable
            onPress={() => router.push('/search')}
            style={styles.searchIconBtn}
            hitSlop={8}
            accessibilityLabel="Search menu"
          >
            <AppIcon name="search" size={18} color={colors.primary} />
          </Pressable>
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
      {/* Category Filter Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryTabsScroll}
      >
        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <Pressable
              key={cat.id}
              onPress={() => setSelectedCategory(cat.id)}
              style={[
                styles.categoryTab,
                isSelected && styles.categoryTabSelected,
              ]}
            >
              <AppIcon
                name={cat.iconName || 'utensils'}
                size={14}
                color={isSelected ? colors.surface : colors.primary}
              />
              <AppText
                variant="caption"
                weight={isSelected ? 'bold' : 'medium'}
                color={isSelected ? colors.surface : colors.textPrimary}
                style={{ marginLeft: 5 }}
              >
                {cat.name}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Filter & Sort Bar */}
      <View style={styles.filterBar}>
        {/* Interactive Global VEG Toggle Switch */}
        <Pressable
          onPress={toggleVegOnly}
          style={({ pressed }) => [
            styles.vegToggleBtn,
            isVegOnly && styles.vegToggleBtnActive,
            pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
          ]}
          hitSlop={6}
          accessibilityRole="switch"
          accessibilityState={{ checked: isVegOnly }}
          accessibilityLabel={isVegOnly ? 'Pure veg mode active. Tap to show all dishes' : 'Turn on vegetarian only mode'}
        >
          <View style={[styles.vegBox, isVegOnly && styles.vegBoxActive]}>
            <View style={styles.vegDot} />
          </View>
          <AppText
            variant="tiny"
            weight="heavy"
            color={isVegOnly ? colors.forestGreen : colors.textPrimary}
            style={{ marginLeft: 4, marginRight: 6 }}
          >
            VEG
          </AppText>
          <View style={[styles.switchTrack, isVegOnly && styles.switchTrackActive]}>
            <View style={[styles.switchThumb, isVegOnly && styles.switchThumbActive]} />
          </View>
        </Pressable>

        {/* Dietary Segment (Visible when veg-only switch is off) */}
        {!isVegOnly ? (
          <View style={styles.dietarySegment}>
            <Pressable
              onPress={() => setSelectedDiet('all')}
              style={[styles.dietBtn, selectedDiet === 'all' && styles.dietBtnActive]}
            >
              <AppText
                variant="tiny"
                weight={selectedDiet === 'all' ? 'bold' : 'normal'}
                color={selectedDiet === 'all' ? colors.primary : colors.textSecondary}
              >
                All
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => setSelectedDiet('veg')}
              style={[styles.dietBtn, selectedDiet === 'veg' && styles.dietBtnActive]}
            >
              <AppText
                variant="tiny"
                weight={selectedDiet === 'veg' ? 'bold' : 'normal'}
                color={selectedDiet === 'veg' ? colors.veg : colors.textSecondary}
              >
                Veg
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => setSelectedDiet('nonveg')}
              style={[styles.dietBtn, selectedDiet === 'nonveg' && styles.dietBtnActive]}
            >
              <AppText
                variant="tiny"
                weight={selectedDiet === 'nonveg' ? 'bold' : 'normal'}
                color={selectedDiet === 'nonveg' ? colors.nonVeg : colors.textSecondary}
              >
                Non-Veg
              </AppText>
            </Pressable>
          </View>
        ) : (
          <View style={styles.pureVegActiveIndicator}>
            <AppText variant="tiny" weight="heavy" color={colors.forestGreen}>
              100% Pure Veg Active
            </AppText>
          </View>
        )}

        {/* Sort Trigger */}
        <Pressable
          onPress={() => setShowSortMenu(!showSortMenu)}
          style={[styles.sortTriggerBtn, selectedSort !== 'default' && styles.sortTriggerBtnActive]}
          hitSlop={6}
          accessibilityLabel="Sort meals"
        >
          <AppIcon
            name="arrow-up-down"
            size={13}
            color={selectedSort !== 'default' ? colors.forestGreen : colors.primary}
          />
          <AppText
            variant="caption"
            weight="bold"
            color={selectedSort !== 'default' ? colors.forestGreen : colors.primary}
            style={styles.sortBtnText}
          >
            {selectedSort !== 'default'
              ? SORT_OPTIONS.find((o) => o.id === selectedSort)?.label || 'Sort'
              : 'Sort'}
          </AppText>
          <AppIcon
            name="chevron-down"
            size={12}
            color={selectedSort !== 'default' ? colors.forestGreen : colors.textSecondary}
            style={{ marginLeft: 3 }}
          />
        </Pressable>
      </View>

      {/* Sort Dropdown Options */}
      {showSortMenu && (
        <View style={styles.sortMenuCard}>
          <AppText variant="caption" weight="bold" color={colors.textPrimary} style={styles.sortHeader}>
            Sort Meals By:
          </AppText>
          {SORT_OPTIONS.map((opt) => (
            <Pressable
              key={opt.id}
              onPress={() => {
                setSelectedSort(opt.id);
                setShowSortMenu(false);
              }}
              style={styles.sortOptionRow}
            >
              <AppText
                variant="caption"
                weight={selectedSort === opt.id ? 'bold' : 'normal'}
                color={selectedSort === opt.id ? colors.accent : colors.textPrimary}
              >
                {opt.label}
              </AppText>
              {selectedSort === opt.id && (
                <AppIcon name="check" size={14} color={colors.accent} />
              )}
            </Pressable>
          ))}
        </View>
      )}

      {/* Product List */}
      {loading ? (
        <LoadingIndicator style={styles.loader} />
      ) : products.length > 0 ? (
        <View style={styles.productList}>
          <AppText variant="caption" color={colors.textSecondary} style={styles.countText}>
            Showing {products.length} of {totalCount} meals
          </AppText>

          <View style={styles.dishesGrid}>
            {products.map((product, idx) => (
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
                  isFavourite={favouriteIds.includes(product.id)}
                  onToggleFavourite={toggleFavourite}
                />
              </StaggerItem>
            ))}
          </View>

          {/* Lazy Loading More Button */}
          {hasMore && (
            <Pressable
              onPress={handleLoadMore}
              disabled={loadingMore}
              style={styles.loadMoreBtn}
            >
              {loadingMore ? (
                <LoadingIndicator size="small" />
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <AppText variant="caption" weight="heavy" color={colors.forestGreen}>
                    Load More Dishes
                  </AppText>
                  <AppIcon name="chevron-down" size={14} color={colors.forestGreen} style={{ marginLeft: 6 }} />
                </View>
              )}
            </Pressable>
          )}
        </View>
      ) : (
        <EmptyState
          title="No Dishes in this Category"
          description="Try changing the dietary filter or selecting another category."
          actionLabel="View All Dishes"
          onAction={() => {
            setSelectedCategory('cat_all');
            setSelectedDiet('all');
          }}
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
    marginRight: spacing.sm,
  },
  headerTitles: {
    flex: 1,
  },
  searchIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryTabsScroll: {
    gap: spacing.xs + 2,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  categoryTabSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    ...shadows.subtle,
  },
  tabIcon: {
    marginRight: 4,
  },
  filterBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  vegToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  vegToggleBtnActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#10B981',
  },
  vegBox: {
    width: 14,
    height: 14,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vegBoxActive: {
    borderColor: colors.veg,
  },
  vegDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.veg,
  },
  switchTrack: {
    width: 26,
    height: 15,
    borderRadius: 8,
    backgroundColor: '#CBD5E1',
    padding: 2,
    justifyContent: 'center',
  },
  switchTrackActive: {
    backgroundColor: '#10B981',
  },
  switchThumb: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-start',
  },
  switchThumbActive: {
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-end',
  },
  pureVegActiveIndicator: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
  },
  dietarySegment: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: 2,
  },
  dietBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  dietBtnActive: {
    backgroundColor: colors.sageGreenLight,
  },
  sortTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderLight,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  sortTriggerBtnActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  sortBtnText: {
    marginLeft: 6,
    lineHeight: 16,
    includeFontPadding: false,
  },
  sortMenuCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  sortHeader: {
    marginBottom: spacing.xs,
  },
  sortOptionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs + 2,
  },
  productList: {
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
  loadMoreBtn: {
    alignSelf: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.sageGreenLight,
    borderRadius: radius.pill,
    marginVertical: spacing.lg,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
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

