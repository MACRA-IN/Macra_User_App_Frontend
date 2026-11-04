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
import { View, StyleSheet, Pressable, ScrollView, RefreshControl, Image, Modal, Platform, StatusBar } from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
  LottieBanner,
  LottieBannerCarousel,
} from '../components';
import { BANNER_CAMPAIGNS } from '../components/common/LottieBannerCarousel';
import catalogueRepository from '../repositories/catalogueRepository';
import orderRepository from '../repositories/orderRepository';
import useCustomerStore from '../store/useCustomerStore';
import useCartStore from '../store/useCartStore';
import useResponsive from '../hooks/useResponsive';

const CANOPY_BG_IMG = require('../../assets/canopy_sunburst_bg.jpg');
const BANNER_TICKET_IMG = require('../../assets/promo_banner_50off_ticket.png');

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { gridColumns, isMobile } = useResponsive();

  // Generously calculate top status bar padding so metrics (time, battery, WiFi/signal) have ample clearance
  const canopyTopPadding = Platform.select({
    ios: Math.max(insets?.top || 0, 50) + 24,
    android: Math.max(insets?.top || 0, StatusBar.currentHeight || 36) + 36,
    default: spacing.xl,
  });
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
  const [activeCampaign, setActiveCampaign] = useState(BANNER_CAMPAIGNS[0]);
  // Only the 3rd motion (Midnight Navy #0B1F3A) has a dark top requiring white text.
  // The 1st motion (Green with top mint glow) and 2nd motion (Cream) require crisp black (#000000) text for visibility.
  const isDarkSlide = activeCampaign?.backgroundColor === '#0B1F3A';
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
      <AppText variant="caption" weight="bold" color={colors.textPrimary} numberOfLines={2} style={styles.catTitle}>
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
      edges={['bottom', 'left', 'right']}
      showDesktopHeader={true}
      showDesktopFooter={false}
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
          {/* Centered Compact Live Tracking Pill (Bigger than Menu, lesser than screen width, centered in middle of screen) */}
          {activeOrder && activeOrder.status !== 'DELIVERED' && (
            <View style={styles.centeredTrackingWrapper}>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/order-tracking',
                    params: { orderId: activeOrder.id },
                  })
                }
                style={({ pressed }) => [
                  styles.compactTrackingPill,
                  pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
                ]}
                accessibilityLabel="Live Order Tracking Widget"
              >
                <View style={styles.compactIconCircle}>
                  <AppIcon
                    name={
                      activeOrder.status === 'OUT_FOR_DELIVERY'
                        ? 'truck'
                        : activeOrder.status === 'PREPARING'
                        ? 'clock'
                        : 'check'
                    }
                    size={12}
                    color={colors.forest}
                  />
                </View>

                <View style={styles.compactTextCol}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <View style={styles.liveDotGreen} />
                    <AppText variant="caption" weight="heavy" color="#183029" numberOfLines={1} style={styles.compactStatusText}>
                      {activeOrder.status === 'OUT_FOR_DELIVERY'
                        ? 'Out for Delivery'
                        : activeOrder.status === 'PREPARING'
                        ? 'Cooking Meal'
                        : 'Order Confirmed'}
                    </AppText>
                  </View>
                </View>

                <View style={styles.compactEtaBadge}>
                  <AppText variant="tiny" weight="heavy" color={colors.forest} style={{ fontSize: 11 }}>
                    {activeOrder.status === 'OUT_FOR_DELIVERY'
                      ? '12m'
                      : `~${activeOrder.estimatedDeliveryMinutes || 25}m`}
                  </AppText>
                  <AppIcon name="chevron-right" size={11} color={colors.forest} style={{ marginLeft: 2 }} />
                </View>

                {/* Integrated bottom progress line */}
                <View style={styles.compactProgressBg}>
                  <View
                    style={[
                      styles.compactProgressFill,
                      activeOrder.status === 'CONFIRMED' && { width: '30%' },
                      activeOrder.status === 'PREPARING' && { width: '60%' },
                      activeOrder.status === 'OUT_FOR_DELIVERY' && { width: '88%' },
                    ]}
                  />
                </View>
              </Pressable>
            </View>
          )}

          {/* Floating Menu Pill (Anchored to right corner) */}
          <View style={[styles.menuRightCornerWrapper, totalCartCount > 0 && { marginBottom: 6 }]}>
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

          {/* Floating Cart Bar (if items in basket) */}
          {totalCartCount > 0 && (
            <View style={styles.cartBarWrapper}>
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
          )}
        </View>
      }
    >
      {/* High-contrast adaptive status bar */}
      <ExpoStatusBar style={isDarkSlide ? 'light' : 'dark'} translucent backgroundColor="transparent" />

      {/* Top Canopy (Seamlessly synchronized with active campaign banner) */}
      <View
        style={[
          styles.topCanopyContainer,
          { backgroundColor: activeCampaign?.backgroundColor || '#043B2C' },
          gridColumns >= 3 && styles.topCanopyDesktop,
        ]}
      >
        {/* Dynamic Multi-Slide Lottie Promotional Banner Carousel: Anchored at Starting Point of the App */}
        <View style={[styles.heroBannerPressable, gridColumns >= 3 && styles.heroBannerDesktop]}>
          <LottieBannerCarousel
            isDesktop={gridColumns >= 3}
            style={styles.heroBannerImage}
            onSlideChange={setActiveCampaign}
          />
        </View>

        {/* Canopy Header & Search Filter Overlaid at Starting Point of the App with Status Bar Clearance */}
        <View
          style={[styles.canopyHeaderSection, { paddingTop: canopyTopPadding }]}
          pointerEvents="box-none"
        >
          {/* Swish-style Delivery ETA & Location Selector on Left, Quick Action Icons on Right */}
          <View style={styles.locationEtaContainer}>
            <Pressable
              onPress={() => router.push('/location')}
              style={styles.locationEtaLeft}
              hitSlop={8}
              accessibilityLabel="Delivery location and ETA"
            >
              <View style={styles.etaRow}>
                <AppText
                  variant="title1"
                  weight="heavy"
                  color={isDarkSlide ? '#FFFFFF' : '#000000'}
                  style={styles.etaMinutes}
                >
                  {assignedKitchen?.estimatedDeliveryMinutes || 25} Mins
                </AppText>
              </View>

              <View style={styles.locationSelectorRow}>
                <AppText
                  variant="bodySmall"
                  weight="bold"
                  color={isDarkSlide ? 'rgba(255, 255, 255, 0.90)' : '#000000'}
                  numberOfLines={1}
                  style={styles.locationLabelText}
                >
                  {selectedAddress?.label
                    ? `${selectedAddress.label} • ${selectedAddress.area || selectedLocation?.area || 'Madhapur'}`
                    : selectedLocation?.label || 'Madhapur, Hyderabad'}
                </AppText>
                <AppIcon
                  name="chevron-down"
                  size={14}
                  color={isDarkSlide ? '#FFFFFF' : '#000000'}
                  style={styles.locationChevron}
                />
              </View>
            </Pressable>

            {/* Quick Action Icons: Like / Favourites and Profile */}
            <View style={styles.headerRightActions}>
              {/* Favourites Shortcut */}
              <Pressable
                onPress={() => router.push('/favourites')}
                style={[
                  styles.iconActionBtnCanopy,
                  isDarkSlide && styles.iconActionBtnCanopyDark,
                ]}
                hitSlop={8}
                accessibilityLabel="Favourites"
              >
                <AppIcon
                  name="heart"
                  size={20}
                  color={isDarkSlide ? '#FFFFFF' : '#000000'}
                />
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
                style={[
                  styles.iconActionBtnCanopy,
                  isDarkSlide && styles.iconActionBtnCanopyDark,
                ]}
                hitSlop={8}
                accessibilityLabel="Profile & Settings"
              >
                <AppIcon
                  name="user"
                  size={20}
                  color={isDarkSlide ? '#FFFFFF' : '#000000'}
                />
              </Pressable>
            </View>
          </View>

          {/* Search Bar & Instant VEG Toggle Switch */}
          <View style={styles.searchFilterContainer}>
            <Pressable
              onPress={() => router.push('/search')}
              style={[
                styles.searchBar,
                isDarkSlide && styles.searchBarDark,
              ]}
              accessibilityLabel="Search menu"
            >
              <AppIcon
                name="search"
                size={16}
                color={isDarkSlide ? '#FFFFFF' : '#000000'}
                style={styles.searchIcon}
              />
              <AppText
                variant="bodySmall"
                color={isDarkSlide ? 'rgba(255, 255, 255, 0.90)' : '#000000'}
                style={styles.searchPlaceholder}
                numberOfLines={1}
              >
                Search bowls, wraps, or recipes
              </AppText>
            </Pressable>

            <Pressable
              onPress={toggleVegOnly}
              style={({ pressed }) => [
                styles.vegToggleBtn,
                isDarkSlide && styles.vegToggleBtnDark,
                isVegOnly && styles.vegToggleBtnActive,
                pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
              ]}
              hitSlop={6}
              accessibilityRole="switch"
              accessibilityState={{ checked: isVegOnly }}
              accessibilityLabel={isVegOnly ? 'Pure veg mode active. Tap to show all dishes' : 'Turn on vegetarian only mode'}
            >
              <View style={[styles.vegBox, isDarkSlide && styles.vegBoxDark, isVegOnly && styles.vegBoxActive]}>
                <View style={styles.vegDot} />
              </View>
              <AppText
                variant="tiny"
                weight="heavy"
                color={isDarkSlide ? '#FFFFFF' : '#000000'}
                style={styles.vegToggleLabel}
              >
                VEG
              </AppText>
              <View style={[styles.switchTrack, isDarkSlide && styles.switchTrackDark, isVegOnly && styles.switchTrackActive]}>
                <View style={[styles.switchThumb, isVegOnly && styles.switchThumbActive]} />
              </View>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Food Categories Rail - 2-Row Layout with Blended Transparent Style */}
      <View style={styles.sectionHeaderRow}>
        <View>
          <AppText variant="title2" weight="heavy" color={colors.textPrimary}>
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

      {/* Food Categories Rail - Responsive Layout: Evenly spaced grid on desktop/tablet, 2 independent scrolling rows on mobile */}
      <View style={[styles.independentCategoriesWrapper, !isMobile && styles.desktopCategoriesWrapper]}>
        {isMobile ? (
          <>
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
          </>
        ) : (
          <View style={styles.desktopCategoriesGrid}>
            {categories.map(renderCategoryItem)}
          </View>
        )}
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
              <AppText variant="title2" weight="heavy" color={colors.textPrimary}>
                Chef's Featured Picks
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                High-demand balanced meals cooked fresh today
              </AppText>
            </View>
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
              <AppText variant="title2" weight="heavy" color={colors.textPrimary}>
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
              <AppText variant="title2" weight="heavy" color={colors.textPrimary}>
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
                <AppText variant="title2" weight="heavy" color={colors.textPrimary}>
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
    backgroundColor: colors.primary, // Neon Pink #FF2B85
    marginHorizontal: -spacing.screenPadding,
    marginTop: -spacing.screenPadding,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    overflow: 'hidden',
    marginBottom: spacing.md,
    paddingBottom: 0,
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
  canopyHeaderSection: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.screenPadding,
    zIndex: 2,
  },
  canopyContent: {
    paddingHorizontal: spacing.screenPadding,
    paddingTop: Platform.OS === 'ios' ? spacing.sm : spacing.xs + 2,
    paddingBottom: spacing.xs,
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
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.12)',
    position: 'relative',
  },
  iconActionBtnCanopyDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
    borderColor: 'rgba(255, 255, 255, 0.35)',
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
    alignItems: 'center',
    paddingVertical: spacing.xs,
    marginBottom: spacing.xs + 2,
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
  dynamicIslandBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primaryHover, // Deep Neon Pink dynamic island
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
    marginBottom: spacing.xs,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderRadius: radius.search,
    height: 46,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 0, 0, 0.20)',
  },
  searchBarDark: {
    backgroundColor: 'transparent',
    borderColor: 'rgba(255, 255, 255, 0.45)',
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
    backgroundColor: 'transparent',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.search,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 0, 0, 0.20)',
  },
  vegToggleBtnDark: {
    backgroundColor: 'transparent',
    borderColor: 'rgba(255, 255, 255, 0.45)',
  },
  vegToggleBtnActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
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
  vegBoxDark: {
    borderColor: 'rgba(255, 255, 255, 0.70)',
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
  switchTrackDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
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
    aspectRatio: 1,
    marginTop: 0,
    alignSelf: 'center',
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  heroBannerDesktop: {
    width: '100%',
    maxWidth: 960,
    maxHeight: 520,
    aspectRatio: undefined,
    height: 480,
    alignSelf: 'center',
    marginTop: 0,
    backgroundColor: 'transparent',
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
  desktopCategoriesWrapper: {
    paddingVertical: spacing.sm,
  },
  desktopCategoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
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
    width: '50%',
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
  centeredTrackingWrapper: {
    width: '100%',
    maxWidth: 600,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  compactTrackingPill: {
    width: 240,
    maxWidth: '92%',
    height: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 8,
    paddingRight: 10,
    borderWidth: 1,
    borderColor: '#DCE3D8',
    position: 'relative',
    overflow: 'hidden',
    alignSelf: 'center',
    ...shadows.elevated,
  },
  compactIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#EAF0E6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  compactTextCol: {
    flex: 1,
    justifyContent: 'center',
  },
  compactStatusText: {
    fontSize: 12,
    lineHeight: 15,
  },
  liveDotGreen: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.forest,
  },
  compactEtaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.softGreen,
    borderRadius: 8,
    paddingVertical: 3,
    paddingHorizontal: 6,
    marginLeft: 4,
  },
  compactProgressBg: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2.5,
    backgroundColor: '#EFF2EA',
  },
  compactProgressFill: {
    height: '100%',
    backgroundColor: colors.forest,
  },
  cartBarWrapper: {
    width: '100%',
    maxWidth: 600,
  },
  menuRightCornerWrapper: {
    width: '100%',
    maxWidth: 1280,
    alignItems: 'flex-end',
    paddingRight: spacing.md,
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
    backgroundColor: colors.forest, // Deep Forest Emerald
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
    ...shadows.elevated,
  },
  floatingMenuPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.forest, // Deep Forest Emerald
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
    backgroundColor: colors.forest, // Deep Forest Emerald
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
