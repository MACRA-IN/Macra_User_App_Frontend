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

import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  LottieBannerCarousel,
} from '../components';
import { BANNER_CAMPAIGNS } from '../components/common/LottieBannerCarousel';
import CampaignPopup from '../components/common/CampaignPopup';
import { HomeSkeleton } from '../components/common/Skeletons';
import ComingSoonCoverageView from '../components/location/ComingSoonCoverageView';
import catalogueRepository from '../repositories/catalogueRepository';
import orderRepository from '../repositories/orderRepository';
import { kitchenRepository } from '../repositories/kitchenRepository';
import useCustomerStore from '../store/useCustomerStore';
import useLocationStore from '../store/useLocationStore';
import useCartStore from '../store/useCartStore';
import useResponsive from '../hooks/useResponsive';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { gridColumns, isMobile, width: screenWidth } = useResponsive();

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

  const deliveryLocation = useLocationStore((state) => state.deliveryLocation);
  const deviceLocation = useLocationStore((state) => state.deviceLocation);
  const isConfirmCardDismissed = useLocationStore((state) => state.isConfirmCardDismissed);
  const dismissConfirmCard = useLocationStore((state) => state.dismissConfirmCard);
  const isAcquiring = useLocationStore((state) => state.isAcquiring);

  const [isServiceable, setIsServiceable] = useState(true);
  const [coverageStatus, setCoverageStatus] = useState(null);

  const lastKitchenAssignRef = useRef({ key: null, at: 0 });
  // Keep serviceability & kitchen assignment in sync with deliveryLocation
  useEffect(() => {
    if (deliveryLocation?.latitude && deliveryLocation?.longitude) {
      const locKey = `${deliveryLocation.latitude}:${deliveryLocation.longitude}`;
      lastKitchenAssignRef.current = { key: locKey, at: Date.now() };
      kitchenRepository
        .assignKitchen(deliveryLocation)
        .then((kRes) => {
          setIsServiceable(Boolean(kRes?.isServiceable));
          setCoverageStatus(
            kRes?.isServiceable
              ? null
              : {
                  withinServiceArea: Boolean(kRes?.withinServiceArea),
                  temporarilyUnavailable: Boolean(kRes?.temporarilyUnavailable),
                  reason: kRes?.reason || null,
                  title: kRes?.title || null,
                  message: kRes?.message || null,
                  opensAt: kRes?.opensAt || null,
                }
          );
          if (kRes?.assignedKitchen) {
            useCustomerStore.getState().setAssignedKitchen(kRes.assignedKitchen);
          }
        })
        .catch(() => {
          setIsServiceable(true);
          setCoverageStatus(null);
        });
    }
  }, [deliveryLocation?.latitude, deliveryLocation?.longitude]);

  const [categories, setCategories] = useState([]);
  const [activeCampaign, setActiveCampaign] = useState(BANNER_CAMPAIGNS[0]);
  const isDarkSlide = Boolean(activeCampaign?.isDark);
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
  const activeKitchenId = assignedKitchen?.id || null;

  // Dietary filter reactivity across entire dashboard
  const displayedFeatured = isVegOnly ? featuredProducts.filter((p) => p.isVeg) : featuredProducts;
  const displayedPopular = isVegOnly ? popularProducts.filter((p) => p.isVeg) : popularProducts;
  const displayedRecommended = isVegOnly ? recommendedProducts.filter((p) => p.isVeg) : recommendedProducts;

  const refreshActiveOrder = useCallback(async () => {
    const { isAuthenticated: authed, authToken, customer: cust } = useCustomerStore.getState();
    if (!authed || !authToken || cust?.isGuest) {
      setActiveOrder(null);
      return;
    }
    try {
      const ordersRes = await orderRepository.getOrderHistory();
      if (ordersRes?.success && ordersRes.orders?.length > 0) {
        const live = ordersRes.orders.find(
          (o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED' && o.status !== 'REJECTED_KITCHEN_BUSY'
        );
        setActiveOrder(live || null);
      } else {
        setActiveOrder(null);
      }
    } catch {
      // keep previous activeOrder silently on transient failure
    }
  }, []);

  const loadDashboardData = useCallback(async (forceRefresh = false) => {
    try {
      setError(null);
      const { isAuthenticated: authed, authToken, customer: cust } = useCustomerStore.getState();
      const canFetchOrders = Boolean(authed && authToken && !cust?.isGuest);
      const [catRes, prodRes, ordersRes] = await Promise.all([
        catalogueRepository.getCategories({ kitchenId: activeKitchenId, forceRefresh }),
        catalogueRepository.getProducts({ kitchenId: activeKitchenId, limit: 50, forceRefresh }),
        canFetchOrders ? orderRepository.getOrderHistory() : Promise.resolve({ success: true, orders: [] }),
      ]);

      if (catRes.success) {
        setCategories(catRes.categories);
        if (Platform.OS !== 'web') {
          catRes.categories.forEach((c) => {
            const u = c?.image || c?.imageUrl;
            if (u && typeof u === 'string' && u.startsWith('http')) {
              Image.prefetch(u).catch(() => {});
            }
          });
        }
      }
      if (prodRes.success) {
        const all = prodRes.products || [];
        setFeaturedProducts(all.filter((p) => p.isFeatured));
        setPopularProducts(all.filter((p) => p.isPopular));
        const rec = all.filter((p) => !p.isFeatured && !p.isPopular);
        setRecommendedProducts(rec.length > 0 ? rec : all);
        if (Platform.OS !== 'web') {
          all.slice(0, 12).forEach((p) => {
            const u = p?.image || p?.imageUrl;
            if (u && typeof u === 'string' && u.startsWith('http')) {
              Image.prefetch(u).catch(() => {});
            }
          });
        }
      }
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
    loadDashboardData(false);
  }, [loadDashboardData]);

  // Re-check active order and refresh live kitchen ETA when returning to Home
  useFocusEffect(
    useCallback(() => {
      refreshActiveOrder();
      if (deliveryLocation?.latitude && deliveryLocation?.longitude) {
        const locKey = `${deliveryLocation.latitude}:${deliveryLocation.longitude}`;
        const recent =
          lastKitchenAssignRef.current.key === locKey &&
          Date.now() - lastKitchenAssignRef.current.at < 8000;
        if (!recent) {
          lastKitchenAssignRef.current = { key: locKey, at: Date.now() };
          kitchenRepository
            .assignKitchen(deliveryLocation)
            .then((kRes) => {
              setIsServiceable(Boolean(kRes?.isServiceable));
              setCoverageStatus(
                kRes?.isServiceable
                  ? null
                  : {
                      withinServiceArea: Boolean(kRes?.withinServiceArea),
                      temporarilyUnavailable: Boolean(kRes?.temporarilyUnavailable),
                      reason: kRes?.reason || null,
                      title: kRes?.title || null,
                      message: kRes?.message || null,
                      opensAt: kRes?.opensAt || null,
                    }
              );
              if (kRes?.assignedKitchen) {
                useCustomerStore.getState().setAssignedKitchen(kRes.assignedKitchen);
              }
            })
            .catch(() => {});
        }
      }
    }, [refreshActiveOrder, deliveryLocation?.latitude, deliveryLocation?.longitude])
  );

  // Keep Home's floating order pill ETA live while an active order is in progress
  useEffect(() => {
    if (!activeOrder?.id) return undefined;
    const timer = setInterval(refreshActiveOrder, 10000);
    return () => clearInterval(timer);
  }, [activeOrder?.id, refreshActiveOrder]);

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData(true);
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
        ) : (
          <View style={styles.catIconFallback}>
            <AppIcon name={cat.iconName || 'utensils'} size={22} color={colors.accent} />
          </View>
        )}
      </View>
      <AppText variant="caption" weight="bold" color={colors.textPrimary} numberOfLines={2} style={styles.catTitle}>
        {cat.name}
      </AppText>
      {cat.itemCount != null && (
        <AppText variant="tiny" color={colors.textMuted} style={styles.catCountText}>
          {cat.itemCount} {cat.itemCount === 1 ? 'item' : 'items'}
        </AppText>
      )}
    </Pressable>
  );

  const isConfirmedOutOfCoverage =
    Boolean(deliveryLocation?.latitude && deliveryLocation?.longitude) &&
    !isServiceable &&
    Boolean(coverageStatus) &&
    !coverageStatus.temporarilyUnavailable &&
    coverageStatus.withinServiceArea === false;

  if (isConfirmedOutOfCoverage) {
    return (
      <ComingSoonCoverageView
        location={deliveryLocation}
        onChangeLocation={() => router.push('/location')}
        showBack={Boolean(router.canGoBack?.())}
      />
    );
  }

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
                        : ['PREPARING', 'READY_FOR_PICKUP'].includes(activeOrder.status)
                        ? 'clock'
                        : 'check'
                    }
                    size={12}
                    color={colors.forest}
                  />
                </View>

                <View style={styles.compactTextCol}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <View style={styles.liveDotGreen} />
                    <AppText variant="caption" weight="heavy" color="#183029" numberOfLines={1} style={styles.compactStatusText}>
                      {activeOrder.status === 'OUT_FOR_DELIVERY'
                        ? 'Out for Delivery'
                        : activeOrder.status === 'READY_FOR_PICKUP'
                        ? 'Ready · Rider arriving'
                        : activeOrder.status === 'PREPARING'
                        ? 'Preparing Meal'
                        : activeOrder.status === 'ACCEPTED'
                        ? 'Kitchen Accepted'
                        : 'Order Confirmed'}
                    </AppText>
                    <AppText variant="tiny" weight="bold" color="#64748B" numberOfLines={1}>
                      #{activeOrder.displayCode || activeOrder.id}
                    </AppText>
                  </View>
                </View>

                <View style={styles.compactEtaBadge}>
                  <AppText variant="tiny" weight="heavy" color={colors.forest} style={{ fontSize: 11 }}>
                    {activeOrder.estimatedDeliveryMinutes != null
                      ? `Track · ~${activeOrder.estimatedDeliveryMinutes}m`
                      : 'Track Order'}
                  </AppText>
                  <AppIcon name="chevron-right" size={11} color={colors.forest} style={{ marginLeft: 2 }} />
                </View>

                {/* Integrated bottom progress line */}
                <View style={styles.compactProgressBg}>
                  <View
                    style={[
                      styles.compactProgressFill,
                      activeOrder.status === 'CONFIRMED' && { width: '20%' },
                      activeOrder.status === 'ACCEPTED' && { width: '35%' },
                      activeOrder.status === 'PREPARING' && { width: '55%' },
                      activeOrder.status === 'READY_FOR_PICKUP' && { width: '72%' },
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
      <CampaignPopup />

      {/* High-contrast adaptive status bar */}
      <ExpoStatusBar style={isDarkSlide ? 'light' : 'dark'} translucent backgroundColor="transparent" />

      {/* Top Canopy (Seamlessly synchronized with active Lottie campaign banner) */}
      <View
        style={[
          styles.topCanopyContainer,
          { backgroundColor: activeCampaign?.backgroundColor || '#087653' },
          gridColumns >= 3 && styles.topCanopyDesktop,
        ]}
      >
        {/* Dynamic Multi-Slide Lottie Promotional Banner Carousel */}
        <View style={[styles.heroBannerPressable, gridColumns >= 3 && styles.heroBannerDesktop]}>
          <LottieBannerCarousel
            isDesktop={gridColumns >= 3}
            style={styles.heroBannerImage}
            onSlideChange={setActiveCampaign}
          />
        </View>

        {/* Canopy Header & Search Filter Overlaid on Top */}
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
                  {assignedKitchen?.estimatedDeliveryMinutes != null
                    ? `${assignedKitchen.estimatedDeliveryMinutes} Mins`
                    : 'Live ETA'}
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
                  {!deliveryLocation && isAcquiring
                    ? 'Finding your location...'
                    : deliveryLocation
                    ? `${deliveryLocation.label || 'Home'} • ${deliveryLocation.area || ''}`
                    : selectedAddress?.label
                    ? `${selectedAddress.label} • ${selectedAddress.area || ''}`
                    : selectedLocation?.label || 'Select Delivery Location'}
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
              style={styles.searchBar}
              accessibilityLabel="Search menu"
            >
              <AppIcon
                name="search"
                size={18}
                color="#FFFFFF"
                style={styles.searchIcon}
              />
              <AppText
                variant="bodySmall"
                weight="medium"
                color="rgba(255, 255, 255, 0.88)"
                style={styles.searchPlaceholder}
                numberOfLines={1}
              >
                {screenWidth < 375 ? 'Search dishes' : 'Search "comfort food"'}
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
                color="#FFFFFF"
                style={styles.vegToggleLabel}
              >
                VEG
              </AppText>
              <View style={[styles.switchTrack, isVegOnly && styles.switchTrackActive]}>
                <View style={[styles.switchThumb, isVegOnly && styles.switchThumbActive]} />
              </View>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Unserviceable Coverage Warning Banner */}
      {!isServiceable && deliveryLocation && (
        <View style={styles.unserviceableBanner}>
          <View style={styles.unserviceableLeft}>
            <AppIcon name="alert" size={18} color="#DC2626" />
            <View style={{ marginLeft: 10, flex: 1 }}>
              <AppText variant="bodySmall" weight="bold" color="#991B1B">
                {coverageStatus?.temporarilyUnavailable
                  ? coverageStatus.title || 'Kitchen Closed Right Now'
                  : "Macra isn't available at your location yet."}
              </AppText>
              <AppText variant="caption" color="#B91C1C">
                {coverageStatus?.temporarilyUnavailable
                  ? coverageStatus.message ||
                    (coverageStatus.opensAt
                      ? `The kitchen is closed. It opens at ${coverageStatus.opensAt}.`
                      : 'Please check back during operating hours.')
                  : 'Macra currently serves select hubs across Hyderabad'}
              </AppText>
            </View>
          </View>
          {!coverageStatus?.temporarilyUnavailable && (
            <Pressable onPress={() => router.push('/location')} style={styles.changeLocBtn}>
              <AppText variant="caption" weight="bold" color="#DC2626">
                Change location
              </AppText>
            </Pressable>
          )}
        </View>
      )}

      {/* Non-Blocking Doorstep Confirm Card for Device Location */}
      {deliveryLocation?.source === 'device' && !isConfirmCardDismissed && isServiceable && (
        <View style={styles.doorstepConfirmCard}>
          <View style={styles.doorstepCardTop}>
            <View style={styles.doorstepPinCircle}>
              <AppIcon name="map-pin" size={15} color={colors.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <AppText variant="bodySmall" weight="bold" color={colors.textPrimary}>
                Delivering to {deliveryLocation.area || 'your current area'}. Is this right?
              </AppText>
              <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                {deliveryLocation.formattedAddress || 'Detected from live GPS'}
              </AppText>
            </View>
          </View>

          <View style={styles.doorstepCardActions}>
            {deliveryLocation.accuracyMeters && deliveryLocation.accuracyMeters > 30 ? (
              <Pressable
                onPress={() => router.push('/location-pin')}
                style={styles.fineTuneBtn}
              >
                <AppText variant="caption" weight="bold" color={colors.primary}>
                  Fine-tune on map
                </AppText>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => router.push('/location')}
              style={styles.doorstepChangeBtn}
            >
              <AppText variant="caption" weight="bold" color={colors.textSecondary}>
                Change
              </AppText>
            </Pressable>
            <Pressable
              onPress={dismissConfirmCard}
              style={styles.doorstepYesBtn}
            >
              <AppText variant="caption" weight="bold" color="#FFFFFF">
                Yes, deliver here
              </AppText>
            </Pressable>
          </View>
        </View>
      )}

      {/* Food Categories Rail - 2-Row Layout with Blended Transparent Style */}
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionTitleCol}>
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
          style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 0 }}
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
            <View style={styles.sectionTitleCol}>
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
            <View style={styles.sectionTitleCol}>
              <AppText variant="title2" weight="heavy" color={colors.textPrimary}>
                Popular in Hyderabad
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                Frequently ordered in {assignedKitchen?.hubName || 'your area'}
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
            <View style={styles.sectionTitleCol}>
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

      {loading && <HomeSkeleton />}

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
                  Direct from {assignedKitchen?.name || 'your Macra kitchen'}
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
    backgroundColor: '#087653',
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
    backgroundColor: 'rgba(20, 20, 24, 0.58)',
    borderRadius: 999,
    height: 48,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 3,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 14.5,
  },
  vegToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(20, 20, 24, 0.58)',
    paddingHorizontal: 12,
    height: 48,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 3,
  },
  vegToggleBtnActive: {
    backgroundColor: 'rgba(10, 36, 22, 0.72)',
    borderColor: 'rgba(16, 185, 129, 0.65)',
  },
  vegToggleLabel: {
    marginLeft: 6,
    marginRight: 8,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  vegBox: {
    width: 14,
    height: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.70)',
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vegBoxActive: {
    borderColor: '#10B981',
  },
  vegDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  switchTrack: {
    width: 38,
    height: 22,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.30)',
    padding: 2,
    justifyContent: 'center',
  },
  switchTrackActive: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  switchThumb: {
    width: 16,
    height: 16,
    borderRadius: 8,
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
  // Title on the left takes the free space and wraps; the "View All" link keeps its size and a gap.
  sectionTitleCol: {
    flex: 1,
    minWidth: 0,
    marginRight: spacing.md,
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
  unserviceableBanner: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginHorizontal: spacing.screenPadding,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unserviceableLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  changeLocBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    marginLeft: 8,
  },
  doorstepConfirmCard: {
    backgroundColor: '#FFF5F8',
    borderColor: '#FCE7F3',
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: spacing.md,
    marginHorizontal: spacing.screenPadding,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    ...shadows.sm,
  },
  doorstepCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  doorstepPinCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FDE8F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doorstepCardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.04)',
  },
  fineTuneBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  doorstepChangeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  doorstepYesBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
});
