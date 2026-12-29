/**
 * Macra Food — Food Categories Screen (Screen 3)
 * Full visual directory of nutrition-tailored meal categories.
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
  LoadingIndicator,
} from '../components';
import catalogueRepository from '../repositories/catalogueRepository';
import useCustomerStore from '../store/useCustomerStore';
import useCartStore from '../store/useCartStore';
import { fontMetrics } from '../theme/typography';

export default function CategoriesScreen() {
  const router = useRouter();
  const { assignedKitchen } = useCustomerStore();
  const { getItemCount, getSubtotal } = useCartStore();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const totalCartCount = getItemCount();
  const cartSubtotal = getSubtotal();

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const res = await catalogueRepository.getCategories();
      if (res.success) {
        setCategories(res.categories);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCategory = (catId) => {
    router.push({
      pathname: '/catalogue',
      params: { categoryId: catId },
    });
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
          >
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.headerTitles}>
            <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
              Food Categories
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Precision nutrition for every fitness & lifestyle goal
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
          Serving live from{' '}
          <AppText variant="tiny" weight="bold" color={colors.forestGreen}>
            {assignedKitchen?.name || 'Macra kitchen'}
          </AppText>
        </AppText>
      </View>

      {/* Categories Grid */}
      {loading ? (
        <LoadingIndicator style={styles.loader} />
      ) : (
        <View style={styles.categoryList}>
          {categories.map((cat) => (
            <Pressable
              key={cat.id}
              onPress={() => handleSelectCategory(cat.id)}
              style={({ pressed }) => [
                styles.categoryCard,
                pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
              ]}
            >
              <View style={styles.cardIconCircle}>
                {(cat.image || cat.imageUrl) ? (
                  <Image
                    source={{ uri: cat.image || cat.imageUrl }}
                    style={styles.cardCatImage}
                    resizeMode="cover"
                  />
                ) : (
                  <AppIcon name={cat.iconName || 'utensils'} size={24} color={colors.accent} />
                )}
              </View>

              <View style={styles.cardContent}>
                <View style={styles.titleRow}>
                  <AppText variant="title3" weight="heavy" color={colors.primary}>
                    {cat.name}
                  </AppText>
                  {cat.itemCount != null && (
                    <View style={styles.itemCountBadge}>
                      <AppText variant="tiny" weight="bold" color={colors.accent}>
                        {cat.itemCount} {cat.itemCount === 1 ? 'meal' : 'meals'}
                      </AppText>
                    </View>
                  )}
                </View>

                {cat.description ? (
                  <AppText variant="caption" color={colors.textSecondary} style={styles.catDesc}>
                    {cat.description}
                  </AppText>
                ) : null}
              </View>

              <AppIcon name="chevron-right" size={16} color={colors.textSecondary} style={styles.chevron} />
            </Pressable>
          ))}
        </View>
      )}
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
  categoryList: {
    gap: spacing.md,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  cardIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
    overflow: 'hidden',
  },
  cardCatImage: {
    width: '100%',
    height: '100%',
  },
  cardContent: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  itemCountBadge: {
    backgroundColor: colors.sageGreenLight,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  catDesc: {
  },
  chevron: {
    ...fontMetrics('title1'),
    marginLeft: spacing.sm,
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
    fontWeight: '700',
  },
});

