/**
 * Macra Food — Search Screen (Screen 2)
 * Live product discovery across meal names, ingredients, and tags within assigned kitchen's menu.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, Pressable, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppInput,
  AppIcon,
  ProductCard,
  EmptyState,
  StaggerItem,
} from '../components';
import { ListScreenSkeleton } from '../components/common/Skeletons';
import catalogueRepository from '../repositories/catalogueRepository';
import useCustomerStore from '../store/useCustomerStore';
import useCartStore from '../store/useCartStore';
import useResponsive from '../hooks/useResponsive';

const RECENT_SEARCHES_KEY = 'macra_menu_recent_searches_v1';
const MAX_RECENT_SEARCHES = 8;

let inMemoryMenuRecentSearches = [];

async function loadMenuRecentSearches() {
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          inMemoryMenuRecentSearches = parsed.slice(0, MAX_RECENT_SEARCHES);
          return inMemoryMenuRecentSearches;
        }
      }
    } else {
      const raw = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          inMemoryMenuRecentSearches = parsed.slice(0, MAX_RECENT_SEARCHES);
          return inMemoryMenuRecentSearches;
        }
      }
    }
  } catch (_) {}
  return inMemoryMenuRecentSearches;
}

async function persistMenuRecentSearches(list) {
  inMemoryMenuRecentSearches = list;
  try {
    const serialized = JSON.stringify(list);
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(RECENT_SEARCHES_KEY, serialized);
    } else {
      await AsyncStorage.setItem(RECENT_SEARCHES_KEY, serialized);
    }
  } catch (_) {}
}

const DIETARY_FILTERS = [
  { id: 'all', label: 'All Dishes' },
  { id: 'veg', label: 'Pure Veg' },
  { id: 'nonveg', label: 'High Protein Non-Veg' },
];

export default function SearchScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const initialQuery = typeof params?.q === 'string' ? params.q : '';
  const { gridColumns } = useResponsive();
  const { assignedKitchen, favouriteIds, toggleFavourite, isVegOnly, toggleVegOnly } = useCustomerStore();
  const {
    addItem,
    decrementItem,
    getItemQuantity,
    getItemCount,
    getSubtotal,
  } = useCartStore();

  const [query, setQuery] = useState(initialQuery);
  const [dietaryFilter, setDietaryFilter] = useState('all');
  const [recentSearches, setRecentSearches] = useState(inMemoryMenuRecentSearches);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const activeKitchenId = assignedKitchen?.id || null;
  const totalCartCount = getItemCount();
  const cartSubtotal = getSubtotal();

  useEffect(() => {
    loadMenuRecentSearches().then((items) => setRecentSearches(items));
  }, []);

  const saveRecentSearch = useCallback((rawTerm) => {
    const clean = String(rawTerm || '').trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [
        clean,
        ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
      ].slice(0, MAX_RECENT_SEARCHES);
      persistMenuRecentSearches(next);
      return next;
    });
  }, []);

  const handleRemoveRecentSearch = useCallback((term) => {
    setRecentSearches((prev) => {
      const next = prev.filter((item) => item.toLowerCase() !== String(term).toLowerCase());
      persistMenuRecentSearches(next);
      return next;
    });
  }, []);

  const handleClearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    persistMenuRecentSearches([]);
  }, []);

  useEffect(() => {
    const delay = query.trim() === '' ? 0 : 300;
    const timer = setTimeout(() => {
      performSearch(query, isVegOnly ? 'veg' : dietaryFilter);
    }, delay);
    return () => clearTimeout(timer);
  }, [query, dietaryFilter, isVegOnly, activeKitchenId]);

  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) return undefined;
    const saveTimer = setTimeout(() => {
      saveRecentSearch(clean);
    }, 900);
    return () => clearTimeout(saveTimer);
  }, [query, saveRecentSearch]);

  const performSearch = async (searchText, filter) => {
    try {
      setLoading(true);
      const effectiveFilter = isVegOnly ? 'veg' : filter;
      const isVeg = effectiveFilter === 'veg' ? true : effectiveFilter === 'nonveg' ? false : null;
      const res = await catalogueRepository.getProducts({
        query: searchText,
        isVeg,
        kitchenId: activeKitchenId,
      });

      if (res.success) {
        setResults(res.products);
        setHasSearched(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleProductPress = (product) => {
    saveRecentSearch(query);
    router.push({
      pathname: '/product-details',
      params: { id: product.id },
    });
  };

  const handleAddToCart = (product) => {
    saveRecentSearch(query);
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
            onPress={() => router.back()}
            style={styles.backBtn}
            hitSlop={8}
          >
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>

          <View style={styles.searchInputWrapper}>
            <AppInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => saveRecentSearch(query)}
              returnKeyType="search"
              placeholder="Search dishes, ingredients (e.g. Quinoa, Salmon)..."
              style={styles.inputContainer}
              leftIcon={<AppIcon name="search" size={16} color={colors.textMuted} />}
              rightIcon={
                query.length > 0 ? (
                  <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear search">
                    <AppIcon name="close" size={14} color={colors.textMuted} />
                  </Pressable>
                ) : null
              }
            />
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
      {/* Dietary Filter & Global Pure Veg Switch */}
      <View style={styles.filterRow}>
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
          accessibilityLabel={isVegOnly ? 'Pure veg search active. Tap to show all dishes' : 'Turn on vegetarian search'}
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

        {!isVegOnly ? (
          DIETARY_FILTERS.map((f) => {
            const isSelected = dietaryFilter === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => setDietaryFilter(f.id)}
                style={[
                  styles.filterPill,
                  isSelected && styles.filterPillSelected,
                ]}
              >
                <AppText
                  variant="caption"
                  weight={isSelected ? 'bold' : 'medium'}
                  color={isSelected ? colors.forestGreen : colors.textSecondary}
                >
                  {f.label}
                </AppText>
              </Pressable>
            );
          })
        ) : (
          <View style={styles.pureVegActiveIndicator}>
            <AppText variant="tiny" weight="heavy" color={colors.forestGreen}>
              100% Pure Veg Active
            </AppText>
          </View>
        )}
      </View>

      {/* Recent Searches (shown when query is empty) */}
      {query.trim().length === 0 && recentSearches.length > 0 && (
        <View style={styles.quickTagsSection}>
          <View style={styles.recentHeaderRow}>
            <AppText variant="caption" weight="bold" color={colors.textPrimary}>
              Recent Searches
            </AppText>
            <Pressable
              onPress={handleClearRecentSearches}
              hitSlop={8}
              accessibilityLabel="Clear recent searches"
            >
              <AppText variant="tiny" weight="bold" color={colors.primary}>
                Clear
              </AppText>
            </Pressable>
          </View>
          <View style={styles.tagChipsWrap}>
            {recentSearches.map((term) => (
              <View key={term} style={styles.recentChip}>
                <Pressable
                  onPress={() => setQuery(term)}
                  style={styles.recentChipMain}
                  hitSlop={4}
                >
                  <AppIcon name="clock" size={12} color={colors.primary} style={{ marginRight: 5 }} />
                  <AppText variant="tiny" weight="semibold" color={colors.primary}>
                    {term}
                  </AppText>
                </Pressable>
                <Pressable
                  onPress={() => handleRemoveRecentSearch(term)}
                  style={styles.recentChipRemove}
                  hitSlop={6}
                  accessibilityLabel={`Remove ${term} from recent searches`}
                >
                  <AppIcon name="close" size={11} color={colors.textSecondary} />
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Kitchen Hub Context */}
      <View style={styles.kitchenContextBar}>
        <AppText variant="tiny" color={colors.textMuted}>
          Searching menu at{' '}
          <AppText variant="tiny" weight="bold" color={colors.forestGreen}>
            {assignedKitchen?.name || 'Macra kitchen'}
          </AppText>
        </AppText>
      </View>

      {/* Search Results */}
      {loading ? (
        <ListScreenSkeleton rows={4} />
      ) : results.length > 0 ? (
        <View style={styles.resultsList}>
          <AppText variant="caption" color={colors.textSecondary} style={styles.resultsCount}>
            Found {results.length} meal(s)
          </AppText>
          <View style={styles.dishesGrid}>
            {results.map((product, idx) => (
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
        </View>
      ) : hasSearched ? (
        <EmptyState
          title="No Dishes Found"
          description={`We couldn't find any dishes matching "${query}". Try searching for bowls, salads, or clean treats.`}
          actionLabel="Clear Search"
          onAction={() => {
            setQuery('');
            setDietaryFilter('all');
          }}
        />
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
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
  searchInputWrapper: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: 0,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  vegToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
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
    borderRadius: radius.pill,
  },
  filterPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  filterPillSelected: {
    backgroundColor: colors.sageGreenLight,
    borderColor: colors.forestGreen,
  },
  quickTagsSection: {
    marginBottom: spacing.md,
  },
  recentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs + 2,
  },
  tagChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sageGreenLight,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
    paddingLeft: spacing.sm,
    paddingRight: spacing.xs + 2,
    paddingVertical: spacing.xs,
  },
  recentChipMain: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recentChipRemove: {
    marginLeft: 6,
    padding: 2,
  },
  kitchenContextBar: {
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  resultsList: {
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
  resultsCount: {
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

