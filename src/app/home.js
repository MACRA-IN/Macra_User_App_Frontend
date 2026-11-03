/**
 * Macra Food — Home Dashboard (Screen 1)
 * Contemporary Premium food discovery experience based on Swish UX references.
 * Features:
 * - Brand logo & top header with favourite and profile/settings shortcuts (no cart button in header)
 * - Swish-style delivery ETA ("25 Mins") & location dropdown selector
 * - Clean search bar with instant VEG dietary filter
 * - High-impact hero promotional banner (no horizontal card scrolling)
 * - Two-row uniform food categories with blended transparent background (no card shadows or boxes)
 * - Multi-column responsive dishes grid (4 on wide desktop, 3 on desktop, 2 on tablet, 1 on mobile)
 * - Floating "Menu" pill and bottom popup cart bar
 * - Completely removed bottom navigation bar and welcome message
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, Pressable, ScrollView, RefreshControl, Image, Modal, Platform } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppLogo,
  AppIcon,
  ProductCard,
  LoadingIndicator,
  EmptyState,
  StaggerItem,
} from '../components';
import catalogueRepository from '../repositories/catalogueRepository';
import orderRepository from '../repositories/orderRepository';
import useCustomerStore from '../store/useCustomerStore';
import useCartStore from '../store/useCartStore';
import useResponsive from '../hooks/useResponsive';

const CANOPY_BG_IMG = require('../../assets/canopy_sunburst_bg.jpg');
const BANNER_TICKET_IMG = require('../../assets/promo_banner_50off_ticket.png');

export default function HomeScreen() {
  const router = useRouter();
  const { gridColumns, isMobile } = useResponsive();
  const {
    customer,
    isAuthenticated,
    selectedLocation,
    selectedAddress,
    assignedKitchen,
    favouriteIds,
    toggleFavourite,
    isVegOnly,
    toggleVegOnly,
  } = useCustomerStore();
  const {
    addItem,
    decrementItem,
    getItemQuantity,
    getItemCount,
    getSubtotal,
  } = useCartStore();

  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [popularProducts, setPopularProducts] = useState([]);
  const [recommendedProducts, setRecommendedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [showMenuPopup, setShowMenuPopup] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);

  const totalCartCount = getItemCount();
  const cartSubtotal = getSubtotal();
  const activeKitchenId = assignedKitchen?.id || 'kitchen_hyd_01';

  // Dietary filter reactivity across entire dashboard
  const displayedFeatured = isVegOnly ? featuredProducts.filter((p) => p.isVeg) : featuredProducts;
  const displayedPopular = isVegOnly ? popularProducts.filter((p) => p.isVeg) : popularProducts;
  const displayedRecommended = isVegOnly ? recommendedProducts.filter((p) => p.isVeg) : recommendedProducts;

  const loadDashboardData = useCallback(async () => {
    try {
      setError(null);
      const [catRes, featRes, popRes, recRes, ordersRes] = await Promise.all([
        catalogueRepository.getCategories(),
        catalogueRepository.getFeaturedProducts({ kitchenId: activeKitchenId }),
        catalogueRepository.getPopularProducts({ kitchenId: activeKitchenId }),
        catalogueRepository.getRecommendedProducts({ kitchenId: activeKitchenId }),
        orderRepository.getOrderHistory(),
      ]);

      if (catRes.success) setCategories(catRes.categories);
      if (featRes.success) setFeaturedProducts(featRes.products);
      if (popRes.success) setPopularProducts(popRes.products);
      if (recRes.success) setRecommendedProducts(recRes.products);
      if (ordersRes?.success && ordersRes.orders?.length > 0) {
        const live = ordersRes.orders.find(
          (o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED' && o.status !== 'REJECTED_KITCHEN_BUSY'
        );
        setActiveOrder(live || null);
      } else {
        setActiveOrder(null);
      }
    } catch (err) {
      setError(err.message || 'Failed to load Macra meals. Please check connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeKitchenId]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Re-check order status and refresh active tracking whenever returning to Home
  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [loadDashboardData])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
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

  const renderCategoryItem = (cat) => (
    <Pressable
      key={cat.id}
      onPress={() =>
        router.push({
          pathname: '/catalogue',
          params: { categoryId: cat.id },
        })
      }
      style={({ pressed }) => [
        styles.categoryItem,
        pressed && { opacity: 0.8, transform: [{ scale: 0.96 }] },
      ]}
    >
      <View style={styles.catImageContainer}>
        {(cat.image || cat.imageUrl) ? (
          <Image
            source={{ uri: cat.image || cat.imageUrl }}
            style={styles.catImageThumb}
            resizeMode="cover"
          />
        ) : null}
        <View style={styles.catIconFallback}>
          <AppIcon name={cat.iconName || 'utensils'} size={22} color={colors.accent} />
        </View>
      </View>
      <AppText variant="caption" weight="bold" color={colors.primary} numberOfLines={2} style={styles.catTitle}>
        {cat.name}
      </AppText>
      {cat.itemCount != null && (
        <AppText variant="tiny" color={colors.textMuted} style={styles.catCountText}>
          {cat.itemCount} items
        </AppText>
      )}
    </Pressable>
  );

  return (
    <ScreenContainer
      scrollable
      safeArea
      showDesktopHeader={true}
      showDesktopFooter={true}
      showBottomNav={false}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.accent}
        />
      }
      footerStyle={styles.floatingFooterWrapper}
      footer={
        <View style={styles.bottomBarContainer}>
          {/* Swiggy / Zomato Style Live Order Tracking Popup (Displayed while order is active before delivery is completed) */}
          {activeOrder && activeOrder.status !== 'DELIVERED' && (
            <View style={styles.swiggyTrackingCardWrapper}>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/order-tracking',
                    params: { orderId: activeOrder.id },
                  })
                }
                style={({ pressed }) => [
                  styles.swiggyTrackingCard,
                  pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] },
                ]}
                accessibilityLabel="Live Order Tracking Widget"
              >
                <View style={styles.swiggyTrackingTop}>
                  <View style={styles.swiggyIconCircle}>
                    <AppIcon
                      name={
                        activeOrder.status === 'OUT_FOR_DELIVERY'
                          ? 'truck'
                          : activeOrder.status === 'PREPARING'
                          ? 'clock'
                          : 'check'
                      }
                      size={16}
                      color="#163E32"
                    />
                  </View>

                  <View style={styles.swiggyTextCol}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View style={styles.livePulseDotGreen} />
                      <AppText variant="bodySmall" weight="heavy" color="#183029" numberOfLines={1}>
                        {activeOrder.status === 'OUT_FOR_DELIVERY'
                          ? 'Out for Delivery · Rohan'
                          : activeOrder.status === 'PREPARING'
                          ? 'Cooking Your Meal'
                          : 'Order Confirmed'}
                      </AppText>
                    </View>
                    <AppText variant="tiny" color="#59675E" numberOfLines={1}>
                      Order #{activeOrder.id} · Tap to view live route
                    </AppText>
                  </View>

                  <View style={styles.swiggyEtaPill}>
                    <AppText variant="tiny" weight="heavy" color="#163E32">
                      {activeOrder.status === 'OUT_FOR_DELIVERY'
                        ? '12 mins'
                        : `~${activeOrder.estimatedDeliveryMinutes || 20} mins`}
                    </AppText>
                    <AppIcon name="chevron-right" size={14} color="#163E32" style={{ marginLeft: 3 }} />
                  </View>
                </View>

                {/* Progress bar line */}
                <View style={styles.swiggyProgressBarBg}>
                  <View
                    style={[
                      styles.swiggyProgressBarFill,
                      activeOrder.status === 'CONFIRMED' && { width: '25%' },
                      activeOrder.status === 'PREPARING' && { width: '55%' },
                      activeOrder.status === 'OUT_FOR_DELIVERY' && { width: '85%' },
                    ]}
                  />
                </View>
              </Pressable>
            </View>
          )}

          {totalCartCount > 0 ? (
            <View style={styles.cartAndMenuWrapper}>
              {/* Floating Menu Pill on Right Above Cart Bar */}
              <Pressable
                onPress={() => setShowMenuPopup(true)}
                style={({ pressed }) => [
                  styles.floatingMenuPillRight,
                  styles.floatingMenuAboveCart,
                  pressed && { opacity: 0.85, transform: [{ scale: 0.96 }] },
                ]}
                hitSlop={8}
                accessibilityLabel="Open Menu"
              >
                <AppIcon name="menu" size={15} color="#FFFFFF" />
                <AppText variant="caption" weight="heavy" color="#FFFFFF" style={{ marginLeft: 6 }}>
                  Menu
                </AppText>
              </Pressable>

              <Pressable
                onPress={() => router.push('/cart')}
                style={({ pressed }) => [
                  styles.floatingCartBar,
                  pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
                ]}
                accessibilityLabel="View Shopping Basket"
              >
                <View style={styles.cartBarLeft}>
                  <View style={styles.cartCountPill}>
                    <AppText variant="tiny" weight="heavy" color="#FFFFFF">
                      {totalCartCount}
                    </AppText>
                  </View>
                  <View>
                    <AppText variant="caption" weight="bold" color="#FFFFFF">
                      {totalCartCount} {totalCartCount === 1 ? 'item' : 'items'}
                    </AppText>
                    <AppText variant="body" weight="heavy" color="#FFFFFF">
                      ₹{cartSubtotal}
                    </AppText>
                  </View>
                </View>

                <View style={styles.cartBarRight}>
                  <View style={styles.viewCartButton}>
                    <AppText variant="caption" weight="heavy" color="#FFFFFF">
                      View Cart
                    </AppText>
                    <AppIcon name="arrow-right" size={13} color="#FFFFFF" style={{ marginLeft: 6 }} />
                  </View>
                </View>
              </Pressable>
            </View>
          ) : (
            <View style={styles.menuRightCornerWrapper}>
              <Pressable
                onPress={() => setShowMenuPopup(true)}
                style={({ pressed }) => [
                  styles.floatingMenuPillRight,
                  pressed && { opacity: 0.85, transform: [{ scale: 0.96 }] },
                ]}
                hitSlop={8}
                accessibilityLabel="Open Menu"
              >
                <AppIcon name="menu" size={15} color="#FFFFFF" />
                <AppText variant="caption" weight="heavy" color="#FFFFFF" style={{ marginLeft: 6 }}>
                  Menu
                </AppText>
              </Pressable>
            </View>
          )}
        </View>
      }
    >
      {/* Top Green Canopy (Swish-style integrated brand, ETA, search & banner) */}
      <View style={[styles.topCanopyContainer, gridColumns >= 3 && styles.topCanopyDesktop]}>
        {/* Full-bleed Canopy Background Graphic spanning seamlessly from top to bottom curve */}
        <Image
          source={CANOPY_BG_IMG}
          style={StyleSheet.absoluteFillObject}
          resizeMode="cover"
        />

        {/* Canopy Header & Interactive Content Overlaid on Sunburst Canvas */}
        <View style={styles.canopyContent}>
          {/* Top Header Bar (Mobile viewports only; Desktop/Tablet use DesktopHeader to avoid duplicate logo) */}
          {isMobile && (
            <View style={styles.topBar}>
              <AppLogo size="small" variant="light" />

              <View style={styles.headerRightActions}>
                {/* Favourites Shortcut */}
                <Pressable
                  onPress={() => router.push('/favourites')}
                  style={styles.iconActionBtnCanopy}
                  hitSlop={8}
                  accessibilityLabel="Favourites"
                >
                  <AppIcon name="heart" size={20} color="#FFFFFF" />
                  {favouriteIds.length > 0 && (
                    <View style={styles.actionBadge}>
                      <AppText variant="tiny" weight="bold" color="#FFFFFF">
                        {favouriteIds.length}
                      </AppText>
                    </View>
                  )}
                </Pressable>

                {/* User Settings / Profile Shortcut */}
                <Pressable
                  onPress={() => router.push('/profile')}
                  style={styles.iconActionBtnCanopy}
                  hitSlop={8}
                  accessibilityLabel="Profile & Settings"
                >
                  <AppIcon name="user" size={20} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>
          )}

          {/* Swish-style Delivery ETA & Location Selector */}
          <View style={styles.locationEtaContainer}>
            <Pressable
              onPress={() => router.push('/location')}
              style={styles.locationEtaLeft}
              hitSlop={8}
              accessibilityLabel="Delivery location and ETA"
            >
              <View style={styles.etaRow}>
                <AppText variant="title1" weight="heavy" color="#FFFFFF" style={styles.etaMinutes}>
                  {assignedKitchen?.estimatedDeliveryMinutes || 25} Mins
                </AppText>
              </View>

              <View style={styles.locationSelectorRow}>
                <AppText variant="bodySmall" weight="bold" color="rgba(255, 255, 255, 0.95)" numberOfLines={1} style={styles.locationLabelText}>
                  {selectedAddress?.label
                    ? `${selectedAddress.label} • ${selectedAddress.area || selectedLocation?.area || 'Madhapur'}`
                    : selectedLocation?.label || 'Madhapur, Hyderabad'}
                </AppText>
                <AppIcon name="chevron-down" size={14} color="#FFFFFF" style={styles.locationChevron} />
              </View>
            </Pressable>

            <View style={styles.kitchenBadgeRight}>
              <View style={styles.cloudKitchenPillCanopy}>
                <View style={styles.pulseDotCanopy} />
                <AppText variant="tiny" weight="heavy" color="#FFFFFF">
                  DEDICATED KITCHEN
                </AppText>
              </View>
            </View>
          </View>

          {/* Dynamic Island Live Order Processing Banner */}
          {activeOrder && (
            <Pressable
              onPress={() => router.push({ pathname: '/order-tracking', params: { orderId: activeOrder.id } })}
              style={({ pressed }) => [
                styles.dynamicIslandBar,
                pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
              ]}
              accessibilityLabel="Live Order Dynamic Island Tracker"
            >
              <View style={styles.dynamicIslandLeft}>
                <View style={styles.dynamicIslandIconWrap}>
                  <AppIcon
                    name={activeOrder.status === 'OUT_FOR_DELIVERY' ? 'truck' : 'utensils'}
                    size={14}
                    color="#FFFFFF"
                  />
                </View>
                <View style={styles.dynamicIslandPulseDot} />
                <View style={styles.dynamicIslandTextWrap}>
                  <AppText variant="caption" weight="heavy" color="#FFFFFF">
                    {activeOrder.status === 'OUT_FOR_DELIVERY'
                      ? 'Rider On The Way'
                      : activeOrder.status === 'PREPARING'
                      ? 'Kitchen Preparing'
                      : 'Order Confirmed'}
                  </AppText>
                  <AppText variant="tiny" color="rgba(255, 255, 255, 0.75)">
                    {activeOrder.status === 'OUT_FOR_DELIVERY'
                      ? '~8 mins away'
                      : `~${activeOrder.estimatedDeliveryMinutes || 20} mins to delivery`}
                  </AppText>
                </View>
              </View>

              <View style={styles.dynamicIslandRight}>
                <View style={styles.dynamicTrackPill}>
                  <AppText variant="tiny" weight="heavy" color={colors.forest}>
                    Track Live
                  </AppText>
                  <AppIcon name="arrow-right" size={11} color={colors.forest} style={{ marginLeft: 3 }} />
                </View>
              </View>
            </Pressable>
          )}

          {/* Search Bar & Instant VEG Toggle Switch */}
          <View style={styles.searchFilterContainer}>
            <Pressable
              onPress={() => router.push('/search')}
              style={styles.searchBar}
              accessibilityLabel="Search menu"
            >
              <AppIcon name="search" size={16} color={colors.muted} style={styles.searchIcon} />
              <AppText variant="bodySmall" color={colors.muted} style={styles.searchPlaceholder} numberOfLines={1}>
                Search bowls, wraps, or recipes
              </AppText>
            </Pressable>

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
                style={styles.vegToggleLabel}
              >
                VEG
              </AppText>
              <View style={[styles.switchTrack, isVegOnly && styles.switchTrackActive]}>
                <View style={[styles.switchThumb, isVegOnly && styles.switchThumbActive]} />
              </View>
            </Pressable>
          </View>

          {/* Swish-style High-Impact Promotional Offer Banner (Guaranteed visible across all screens) */}
          <Pressable
            onPress={() => router.push({ pathname: '/catalogue', params: { coupon: 'TRY50' } })}
            style={({ pressed }) => [
              styles.heroBannerPressable,
              gridColumns >= 3 && styles.heroBannerDesktop,
              pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] },
            ]}
            accessibilityLabel="50% Off Unlocked with Free Delivery, Use Code TRY50"
          >
            <Image
              source={BANNER_TICKET_IMG}
              style={styles.heroBannerImage}
              resizeMode="contain"
            />
          </Pressable>
        </View>
      </View>

      {/* Food Categories Rail - 2-Row Layout with Blended Transparent Style */}
      <View style={styles.sectionHeaderRow}>
        <View>
          <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
            Food Categories
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            Nutritionally tuned for every fitness goal
          </AppText>
        </View>
        <Pressable
          onPress={() => router.push('/categories')}
          hitSlop={8}
          style={{ flexDirection: 'row', alignItems: 'center' }}
        >
          <AppText variant="caption" weight="bold" color={colors.forestGreen}>
            View All
          </AppText>
          <AppIcon name="arrow-right" size={12} color={colors.forestGreen} style={{ marginLeft: 4 }} />
        </Pressable>
      </View>

      {/* Food Categories Rail - Each Row Scrolls Independently as a Single Row */}
      <View style={styles.independentCategoriesWrapper}>
        {/* Row 1 - Independent Single Row Scroll */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.singleCategoryRowContainer}
        >
          {categories.slice(0, Math.ceil(categories.length / 2)).map(renderCategoryItem)}
        </ScrollView>

        {/* Row 2 - Independent Single Row Scroll */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.singleCategoryRowContainer}
        >
          {categories.slice(Math.ceil(categories.length / 2)).map(renderCategoryItem)}
        </ScrollView>
      </View>

      {/* Global 100% Pure Veg Active Banner */}
      {isVegOnly && (
        <View style={styles.vegActiveNotice}>
          <View style={[styles.vegBox, styles.vegBoxActive]}>
            <View style={styles.vegDot} />
          </View>
          <View style={{ marginLeft: 8, flex: 1 }}>
            <AppText variant="caption" weight="heavy" color={colors.forestGreen}>
              100% Pure Veg Menu Filter Active
            </AppText>
            <AppText variant="tiny" color={colors.textSecondary}>
              Showing only vegetarian meals across Macra
            </AppText>
          </View>
          <Pressable
            onPress={toggleVegOnly}
            hitSlop={8}
            style={styles.vegResetPill}
            accessibilityLabel="Show all dishes including non-veg"
          >
            <AppText variant="tiny" weight="heavy" color={colors.forestGreen}>
              Show All
            </AppText>
          </Pressable>
        </View>
      )}

      {/* Chef's Featured Picks (3-4 Columns on Desktop, 2 on Tablet, 1 on Mobile) */}
      {displayedFeatured.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <AppText variant="title2" weight="heavy" color={colors.primary}>
                Chef's Featured Picks
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                High-demand balanced meals cooked fresh today
              </AppText>
            </View>
            <Pressable
              onPress={() => router.push('/catalogue')}
              hitSlop={8}
              style={{ flexDirection: 'row', alignItems: 'center' }}
            >
              <AppText variant="caption" weight="bold" color={colors.accent}>
                See Menu
              </AppText>
              <AppIcon name="arrow-right" size={12} color={colors.accent} style={{ marginLeft: 4 }} />
            </Pressable>
          </View>

          <View style={styles.dishesGrid}>
            {displayedFeatured.map((product, idx) => (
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
      )}

      {/* Popular in Hyderabad Rail */}
      {displayedPopular.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <AppText variant="title2" weight="heavy" color={colors.primary}>
                Popular in Hyderabad
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                Frequently ordered in {assignedKitchen?.hubName || 'Madhapur'}
              </AppText>
            </View>
          </View>

          <View style={styles.dishesGrid}>
            {displayedPopular.map((product, idx) => (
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
      )}

      {/* Recommended For You Rail */}
      {displayedRecommended.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <AppText variant="title2" weight="heavy" color={colors.primary}>
                Recommended For You
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                Personalized for clean balanced nutrition
              </AppText>
            </View>
          </View>

          <View style={styles.dishesGrid}>
            {displayedRecommended.map((product, idx) => (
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
      )}

      {loading && <LoadingIndicator style={styles.loader} />}

      {error && (
        <EmptyState
          title="Couldn't Load Meals"
          description={error}
          actionLabel="Try Again"
          onAction={loadDashboardData}
        />
      )}

      {/* Interactive Menu Popup Modal (Right Corner Triggered) */}
      <Modal
        visible={showMenuPopup}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMenuPopup(false)}
      >
        <Pressable style={styles.menuModalBackdrop} onPress={() => setShowMenuPopup(false)}>
          <Pressable style={styles.menuModalCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.menuModalHeader}>
              <View>
                <AppText variant="title2" weight="heavy" color={colors.primary}>
                  The Macra Menu
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
                  Direct from {assignedKitchen?.name || 'Madhapur Kitchen #1'}
                </AppText>
              </View>
              <Pressable
                onPress={() => setShowMenuPopup(false)}
                style={styles.menuModalCloseBtn}
                hitSlop={12}
                accessibilityLabel="Close menu"
              >
                <AppIcon name="close" size={18} color={colors.textSecondary} />
              </Pressable>
            </View>

            {/* Quick Dietary Filter Row */}
            <Pressable
              onPress={toggleVegOnly}
              style={[styles.menuModalVegRow, isVegOnly && styles.menuModalVegRowActive]}
            >
              <View style={styles.menuModalVegLeft}>
                <View style={[styles.vegBox, isVegOnly && styles.vegBoxActive]}>
                  <View style={styles.vegDot} />
                </View>
                <AppText variant="bodySmall" weight="bold" color={colors.textPrimary} style={{ marginLeft: 8 }}>
                  100% Pure Veg Mode
                </AppText>
              </View>
              <View style={[styles.switchTrack, isVegOnly && styles.switchTrackActive]}>
                <View style={[styles.switchThumb, isVegOnly && styles.switchThumbActive]} />
              </View>
            </Pressable>

            {/* Categories List */}
            <ScrollView style={styles.menuModalList} showsVerticalScrollIndicator={false}>
              {categories.map((cat) => (
                <Pressable
                  key={cat.id}
                  onPress={() => {
                    setShowMenuPopup(false);
                    router.push({
                      pathname: '/catalogue',
                      params: { category: cat.id },
                    });
                  }}
                  style={({ pressed }) => [
                    styles.menuModalItem,
                    pressed && { backgroundColor: colors.surfaceSecondary },
                  ]}
                >
                  <View style={styles.menuModalItemLeft}>
                    <View style={styles.menuModalIconBox}>
                      <AppIcon
                        name={
                          cat.id === 'bowls'
                            ? 'package'
                            : cat.id === 'wraps'
                            ? 'briefcase'
                            : cat.id === 'treats'
                            ? 'sparkles'
                            : cat.id === 'drinks'
                            ? 'zap'
                            : 'grid'
                        }
                        size={16}
                        color={colors.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppText variant="body" weight="bold" color={colors.textPrimary}>
                        {cat.name}
                      </AppText>
                      <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                        {cat.description || `${cat.itemCount || 6} wholesome dishes`}
                      </AppText>
                    </View>
                  </View>
                  <View style={styles.menuModalItemRight}>
                    <View style={styles.menuModalBadge}>
                      <AppText variant="tiny" weight="bold" color={colors.primary}>
                        {cat.itemCount || 6}
                      </AppText>
                    </View>
                    <AppIcon name="chevron-right" size={14} color={colors.textMuted} />
                  </View>
                </Pressable>
              ))}

              {/* View Full Catalogue Row */}
              <Pressable
                onPress={() => {
                  setShowMenuPopup(false);
                  router.push('/catalogue');
                }}
                style={styles.viewAllMenuBtn}
              >
                <AppText variant="bodySmall" weight="heavy" color="#FFFFFF">
                  View Full Menu Catalogue
                </AppText>
                <AppIcon name="arrow-right" size={15} color="#FFFFFF" style={{ marginLeft: 6 }} />
              </Pressable>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 90,
  },
  topCanopyContainer: {
    backgroundColor: '#059669', // Emerald Green matching banner sunburst
    marginHorizontal: -spacing.screenPadding,
    marginTop: -spacing.screenPadding,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    overflow: 'hidden',
    marginBottom: spacing.md,
    position: 'relative',
    ...shadows.elevated,
  },
  topCanopyDesktop: {
    marginHorizontal: 0,
    marginTop: spacing.sm,
    borderRadius: 36,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  canopyContent: {
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    marginBottom: spacing.xs,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconActionBtnCanopy: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    position: 'relative',
  },
  actionBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: colors.accent,
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  locationEtaContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  locationEtaLeft: {
    flex: 1,
    marginRight: spacing.sm,
  },
  etaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  etaMinutes: {
    lineHeight: 28,
  },
  locationSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  locationLabelText: {
    maxWidth: 220,
  },
  locationChevron: {
    marginLeft: 4,
  },
  kitchenBadgeRight: {
    alignItems: 'flex-end',
    paddingTop: 4,
  },
  cloudKitchenPillCanopy: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  pulseDotCanopy: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
    marginRight: 6,
  },
  dynamicIslandBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#102F26', // Deep Forest dynamic island
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    ...shadows.elevated,
  },
  dynamicIslandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dynamicIslandIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.forest,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  dynamicIslandPulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.terracotta,
    marginRight: 8,
  },
  dynamicIslandTextWrap: {
    flex: 1,
  },
  dynamicIslandRight: {
    marginLeft: 10,
  },
  dynamicTrackPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.softGreen,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  searchFilterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.search,
    height: 46,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 14,
  },
  vegToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.search,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  vegToggleBtnActive: {
    backgroundColor: colors.card,
    borderColor: colors.forest,
  },
  vegToggleLabel: {
    marginLeft: 5,
    marginRight: 6,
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
    width: 42,
    height: 26,
    borderRadius: 20,
    backgroundColor: '#E3E6DD',
    padding: 3,
    justifyContent: 'center',
  },
  switchTrackActive: {
    backgroundColor: colors.forest,
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-start',
  },
  switchThumbActive: {
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-end',
  },
  vegActiveNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  vegResetPill: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  heroBannerPressable: {
    width: '100%',
    height: 220,
    marginTop: spacing.xs,
  },
  heroBannerDesktop: {
    width: '100%',
    height: 320,
    maxWidth: 920,
    alignSelf: 'center',
    marginTop: spacing.sm,
  },
  heroBannerImage: {
    width: '100%',
    height: '100%',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  independentCategoriesWrapper: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  singleCategoryRowContainer: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingVertical: 2,
  },
  twoRowCategoriesContainer: {
    paddingVertical: spacing.xs,
  },
  twoRowGridColumn: {
    flexDirection: 'column',
    gap: spacing.md,
  },
  categoryRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  categoryItem: {
    width: 76,
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 2,
  },
  catImageContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  catImageThumb: {
    width: 60,
    height: 60,
    borderRadius: 30,
    zIndex: 2,
  },
  catIconFallback: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  catTitle: {
    height: 30,
    lineHeight: 14,
    textAlign: 'center',
  },
  catCountText: {
    marginTop: 2,
    textAlign: 'center',
  },
  section: {
    marginTop: spacing.lg,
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
  floatingFooterWrapper: {
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 99,
  },
  bottomBarContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swiggyTrackingCardWrapper: {
    width: '100%',
    maxWidth: 600,
    marginBottom: 8,
  },
  swiggyTrackingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#163E32',
    ...shadows.elevated,
  },
  swiggyTrackingTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  swiggyIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EAF0E6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  swiggyTextCol: {
    flex: 1,
    paddingRight: 8,
  },
  livePulseDotGreen: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#163E32',
  },
  swiggyEtaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF0E6',
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  swiggyProgressBarBg: {
    height: 3.5,
    backgroundColor: '#EFF2EA',
    borderRadius: 2,
    marginTop: 8,
    overflow: 'hidden',
  },
  swiggyProgressBarFill: {
    height: '100%',
    backgroundColor: '#163E32',
    borderRadius: 2,
  },
  menuRightCornerWrapper: {
    width: '100%',
    maxWidth: 600,
    alignItems: 'flex-end',
    paddingRight: spacing.sm,
    paddingBottom: spacing.xs,
  },
  cartAndMenuWrapper: {
    width: '100%',
    maxWidth: 600,
    alignItems: 'flex-end',
  },
  floatingMenuAboveCart: {
    marginBottom: spacing.xs + 2,
    marginRight: spacing.xs,
  },
  floatingMenuPillRight: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#153A2D', // Deep Forest Green
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
    ...shadows.elevated,
  },
  floatingMenuPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#153A2D',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    ...shadows.elevated,
  },
  menuModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  menuModalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    maxHeight: '80%',
    ...shadows.elevated,
  },
  menuModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  menuModalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuModalVegRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  menuModalVegRowActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  menuModalVegLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuModalList: {
    maxHeight: 340,
  },
  menuModalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: radius.md,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  menuModalItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuModalIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuModalItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  menuModalBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  viewAllMenuBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#153A2D',
    paddingVertical: 14,
    borderRadius: radius.lg,
    marginTop: 16,
    marginBottom: 8,
  },
  floatingCartBar: {
    width: '100%',
    maxWidth: 600,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.forestGreen,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md - 2,
    ...shadows.elevated,
  },
  cartBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartCountPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  cartBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewCartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
  },
  loader: {
    marginVertical: spacing.xl,
  },
});
