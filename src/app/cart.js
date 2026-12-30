/**
 * Macra Food — Unified Basket & Order Review Screen (Step 1 of 2)
 * Combines delivery address confirmation/change, fulfilling kitchen info,
 * editable basket items & customizations, coupons, nutritional summary,
 * and billing estimate. "Proceed to Pay" opens the Razorpay gateway directly (useOnlineCheckout): the order
 * is confirmed only after the server verifies the payment.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, Pressable, Image, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radius, shadows } from '../theme';
import {
  ScreenContainer,
  AppText,
  PriceText,
  AppIcon,
  PrimaryButton,
  LoadingIndicator,
  EmptyState,
  AuthSheet,
  CouponCelebration,
} from '../components';
import useCartStore from '../store/useCartStore';
import useCustomerStore from '../store/useCustomerStore';
import useLocationStore from '../store/useLocationStore';
import { calculateHaversineDistanceKm } from '../services/location/placesSearchService';
import kitchenRepository from '../repositories/kitchenRepository';
import couponRepository from '../repositories/couponRepository';
import networkService from '../services/network/networkService';
import useKitchenOpenStatus from '../hooks/useKitchenOpenStatus';
import { isKitchenClosed, kitchenClosedMessage } from '../utils/kitchenStatus';
import { formatEtaRange, rangeFrom, smoothRange } from '../utils/eta';
import { fontMetrics } from '../theme/typography';
import RazorpayCheckout from '../components/payment/RazorpayCheckout';
import useOnlineCheckout from '../hooks/useOnlineCheckout';
import { syncAccountData } from '../services/session/accountSync';
import { isSavedAddressId } from '../utils/addressMatch';
import SelectAddressSheet from '../components/address/SelectAddressSheet';

const isBackendAddressId = isSavedAddressId;

export default function CartReviewScreen() {
  const router = useRouter();
  const { customer, isAuthenticated, assignedKitchen, selectedLocation, selectedAddress } = useCustomerStore();
  const deliveryLocation = useLocationStore((state) => state.deliveryLocation);
  const deviceLocation = useLocationStore((state) => state.deviceLocation);

  const [showAuthSheet, setShowAuthSheet] = useState(false);
  const [revalidating, setRevalidating] = useState(false);
  const [validationError, setValidationError] = useState(null);
  const [couponCelebration, setCouponCelebration] = useState(null);
  const [suggestedCoupon, setSuggestedCoupon] = useState(null);
  const [applyingSuggested, setApplyingSuggested] = useState(false);
  const [couponInlineError, setCouponInlineError] = useState(null);
  const [hasAnyCoupons, setHasAnyCoupons] = useState(false);
  const checkout = useOnlineCheckout();

  const {
    items,
    incrementItem,
    decrementItem,
    clearCart,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    getSubtotal,
    getDiscountAmount,
    getDeliveryFee,
    getTaxes,
    getPackagingFee,
    getGrandTotal,
    getNutritionalSummary,
    cartKitchenId,
  } = useCartStore();

  // Server-decided open/closed for the basket's kitchen, refreshed on focus and every 30 s.
  const kitchenStatus = useKitchenOpenStatus(cartKitchenId || assignedKitchen?.id || null);
  const kitchenClosed = isKitchenClosed(kitchenStatus);
  const kitchenClosedText = kitchenClosed ? kitchenClosedMessage(kitchenStatus?.opensAt) : null;

  // Estimate for the ACTUAL basket (server uses the items' prep times), refreshed when the basket changes.
  const cartProductKey = useMemo(
    () => [...new Set(items.map((i) => String(i.product?.id || i.id)))].sort().join(','),
    [items]
  );
  const [cartEtaRange, setCartEtaRange] = useState(null);
  const shownCartEtaRef = useRef(null);
  useEffect(() => {
    const lat = selectedAddress?.latitude ?? deliveryLocation?.latitude;
    const lng = selectedAddress?.longitude ?? deliveryLocation?.longitude;
    if (!cartProductKey || lat == null || lng == null) return undefined;
    let alive = true;
    const timer = setTimeout(() => {
      kitchenRepository
        .evaluateKitchenServiceability({ latitude: lat, longitude: lng }, { cartProductIds: cartProductKey.split(',') })
        .then((res) => {
          if (!alive || !res?.isServiceable) return;
          const next = rangeFrom(res.kitchen || res);
          if (next) {
            const smoothed = smoothRange(shownCartEtaRef.current, next);
            shownCartEtaRef.current = smoothed;
            setCartEtaRange(smoothed);
          }
        })
        .catch(() => {});
    }, 400);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [cartProductKey, selectedAddress?.latitude, selectedAddress?.longitude, deliveryLocation?.latitude, deliveryLocation?.longitude]);
  const cartEtaText = formatEtaRange(cartEtaRange || rangeFrom(assignedKitchen));

  const subtotal = getSubtotal();
  const discountAmount = getDiscountAmount();
  const deliveryFee = getDeliveryFee();
  const taxes = getTaxes();
  const packagingFee = getPackagingFee();
  const grandTotal = getGrandTotal();
  const nutrition = getNutritionalSummary();
  const totalItemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  // Load best eligible coupon suggestion for inline "Save ₹X with 'CODE'" card
  useEffect(() => {
    if (subtotal <= 0) {
      setSuggestedCoupon(null);
      return undefined;
    }
    let active = true;
    const estimate = (c) => {
      if (!c || subtotal < (c.minOrderAmount || 0)) return 0;
      if (c.type === 'FREE_DELIVERY') {
        return c.maxDiscount ? Math.min(deliveryFee, c.maxDiscount) : deliveryFee;
      }
      if (c.discountType === 'FLAT') return Math.min(c.discountValue || 0, subtotal);
      if (c.discountType === 'PERCENTAGE') {
        const raw = Math.round((subtotal * (c.discountValue || 0)) / 100 * 100) / 100;
        return c.maxDiscount ? Math.min(raw, c.maxDiscount) : raw;
      }
      return 0;
    };

    couponRepository
      .getAvailableCoupons()
      .then((res) => {
        if (!active || !res.success || !Array.isArray(res.coupons)) return;
        const activeList = res.coupons.filter((c) => !c.isExpired);
        setHasAnyCoupons(activeList.length > 0);
        const eligible = activeList
          .filter((c) => subtotal >= (c.minOrderAmount || 0))
          .map((c) => ({ ...c, estimatedSavings: estimate(c) }))
          .filter((c) => c.estimatedSavings > 0)
          .sort((a, b) => b.estimatedSavings - a.estimatedSavings);

        setSuggestedCoupon(eligible[0] || null);
      })
      .catch(() => {
        if (active) setSuggestedCoupon(null);
      });

    return () => {
      active = false;
    };
  }, [subtotal, deliveryFee]);

  const handleApplySuggestedCoupon = async () => {
    if (!suggestedCoupon?.code || applyingSuggested) return;
    try {
      setApplyingSuggested(true);
      setCouponInlineError(null);
      const res = await couponRepository.validateCoupon(
        suggestedCoupon.code,
        subtotal,
        deliveryFee
      );
      if (res.isValid) {
        applyCoupon(res.coupon);
        setCouponCelebration({
          code: res.coupon.code,
          discount: res.coupon.computedDiscount ?? suggestedCoupon.estimatedSavings,
        });
      } else {
        setCouponInlineError(res.error || 'Could not apply coupon.');
      }
    } catch {
      setCouponInlineError('Could not apply coupon. Try again.');
    } finally {
      setApplyingSuggested(false);
    }
  };

  const [showAddressSheet, setShowAddressSheet] = useState(false);
  const hasSavedAddress = isBackendAddressId(selectedAddress?.addressId || selectedAddress?.id);
  const formattedAddress = hasSavedAddress
    ? selectedAddress?.formattedAddress ||
      selectedAddress?.addressLine ||
      ''
    : '';

  const realName = (n) => {
    const v = String(n || '').trim();
    return ['member', 'customer', 'macra customer'].includes(v.toLowerCase()) ? '' : v;
  };
  const receiverName = hasSavedAddress
    ? realName(selectedAddress?.receiverName) || realName(customer?.name) || ''
    : '';

  const receiverPhone = hasSavedAddress
    ? String(selectedAddress?.receiverPhone || customer?.phone || '')
        .replace(/\D/g, '')
        .slice(-10)
    : '';

  const distanceDiffKm = useMemo(() => {
    if (deliveryLocation?.latitude && deviceLocation?.latitude) {
      return calculateHaversineDistanceKm(
        deviceLocation.latitude,
        deviceLocation.longitude,
        deliveryLocation.latitude,
        deliveryLocation.longitude
      );
    }
    return null;
  }, [
    deliveryLocation?.latitude,
    deliveryLocation?.longitude,
    deviceLocation?.latitude,
    deviceLocation?.longitude,
  ]);

  const isFarAway = distanceDiffKm != null && distanceDiffKm > 5;

  // Signed in from this screen: load the account's saved addresses without auto-selecting default or nearby.
  const handleSignedInFromCart = async () => {
    try {
      setRevalidating(true);
      await syncAccountData({ applyDefaultAddress: false });
    } catch (_) {
      // The address sheet reloads the list itself.
    } finally {
      setRevalidating(false);
    }
    const latest = useCustomerStore.getState().selectedAddress;
    if (!isBackendAddressId(latest?.addressId || latest?.id)) {
      setShowAddressSheet(true);
      return;
    }
    await executePaymentRevalidation();
  };

  const openAddAddressForSpot = () => {
    const spot = deliveryLocation || selectedAddress;
    if (spot?.latitude != null && spot?.longitude != null) {
      router.push({
        pathname: '/address-edit',
        params: {
          lat: String(spot.latitude),
          lng: String(spot.longitude),
          ...(spot.area ? { area: String(spot.area) } : {}),
          ...(spot.pincode ? { pincode: String(spot.pincode) } : {}),
          ...(spot.city ? { city: String(spot.city) } : {}),
          returnTo: '/cart',
        },
      });
    } else {
      router.push({ pathname: '/address-edit', params: { returnTo: '/cart' } });
    }
  };

  const executePaymentRevalidation = async () => {
    try {
      setRevalidating(true);
      setValidationError(null);
      checkout.clearError();

      // Read the address now (it can change during sign-in), not from the last render.
      const latest = useCustomerStore.getState().selectedAddress;
      const addressId = latest?.addressId || latest?.id;

      // A saved delivery address is required to place an order.
      if (!isBackendAddressId(addressId)) {
        setShowAddressSheet(true);
        return;
      }

      // No separate serviceability round trip before paying: creating the order re-checks the address,
      // kitchen and hours on the server, and its errors are shown here (faster gateway opening).
      // Straight to the Razorpay gateway (Step 2 of 2). The order is confirmed only after payment verification.
      await checkout.start({ kitchenId: cartKitchenId || assignedKitchen?.id, addressId });
    } catch (_) {
      setValidationError('Could not open the payment page. Please try again.');
    } finally {
      setRevalidating(false);
    }
  };

  const handleProceedToPayment = async () => {
    if (kitchenClosed) {
      setValidationError(kitchenClosedText);
      return;
    }
    if (!networkService.isConnected) {
      Alert.alert('Offline Mode', 'Please connect to the internet to place your order.', [{ text: 'OK' }]);
      return;
    }
    if (!isAuthenticated || customer?.isGuest) {
      setShowAuthSheet(true);
      return;
    }
    await executePaymentRevalidation();
  };

  const handleChangeAddress = () => {
    setValidationError(null);
    if (!isAuthenticated || customer?.isGuest) {
      router.push({ pathname: '/location', params: { returnTo: '/cart' } });
      return;
    }
    router.push('/checkout-address');
  };

  if (checkout.verifying) {
    return (
      <ScreenContainer safeArea contentContainerStyle={styles.emptyContainer}>
        <LoadingIndicator message="Confirming your payment..." />
        <AppText variant="caption" color={colors.textSecondary} align="center" style={{ marginTop: 8, paddingHorizontal: 24 }}>
          Please do not close the app or press back. Redirecting to your order confirmation...
        </AppText>
      </ScreenContainer>
    );
  }

  if (items.length === 0) {
    return (
      <ScreenContainer safeArea contentContainerStyle={styles.emptyContainer}>
        <View style={styles.header}>
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} style={styles.backBtn} hitSlop={8}>
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
            Review Order
          </AppText>
        </View>

        <EmptyState
          iconName="shopping-bag"
          title="Your Basket is Empty"
          message="Explore Macra's chef-crafted protein bowls, keto salads, and clean smoothies."
          actionTitle="Browse Menu"
          onActionPress={() => router.replace('/home')}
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
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} style={styles.backBtn} hitSlop={8}>
            <AppIcon name="arrow-left" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.headerTitles}>
            <AppText variant="title2" weight="heavy" color={colors.forestGreen}>
              Review Order
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Step 1 of 2 • {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'}
              {cartEtaText ? ` • ${cartEtaText}` : ''}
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
              TOTAL PAYABLE
            </AppText>
            <AppText variant="title1" weight="heavy" color={colors.forest} style={styles.footerAmount}>
              ₹{grandTotal}
            </AppText>
          </View>

          <PrimaryButton
            title={
              !isAuthenticated || customer?.isGuest
                ? 'Log In'
                : !hasSavedAddress
                ? 'Select Address'
                : checkout.verifying
                ? 'Verifying...'
                : 'Proceed to Pay'
            }
            icon={<AppIcon name={!hasSavedAddress && isAuthenticated && !customer?.isGuest ? 'map-pin' : 'arrow-right'} size={16} color="#FFFFFF" />}
            onPress={() => {
              if (isAuthenticated && !customer?.isGuest && !hasSavedAddress) {
                setShowAddressSheet(true);
                return;
              }
              handleProceedToPayment();
            }}
            loading={revalidating || checkout.busy}
            disabled={kitchenClosed || checkout.busy}
            style={styles.checkoutBtn}
          />
        </View>
      }
    >
      <SelectAddressSheet
        visible={showAddressSheet}
        onClose={() => setShowAddressSheet(false)}
        onAddNew={openAddAddressForSpot}
        referenceLocation={deliveryLocation}
        onSelected={() => setValidationError(null)}
      />

      <AuthSheet
        visible={showAuthSheet}
        onClose={() => setShowAuthSheet(false)}
        onSuccess={() => {
          setShowAuthSheet(false);
          handleSignedInFromCart();
        }}
      />

      <CouponCelebration
        visible={Boolean(couponCelebration)}
        code={couponCelebration?.code}
        discount={couponCelebration?.discount}
        onClose={() => setCouponCelebration(null)}
      />

      {/* Kitchen closed (server status) */}
      {kitchenClosedText && kitchenClosedText !== validationError && (
        <View style={styles.errorBanner}>
          <AppIcon name="alert" size={14} color={colors.error} />
          <AppText variant="caption" weight="bold" color={colors.error} style={{ marginLeft: 6, flex: 1 }}>
            {kitchenClosedText}
          </AppText>
        </View>
      )}

      {/* Revalidation / payment error banner */}
      {(validationError || checkout.error) && (
        <View style={styles.errorBanner}>
          <AppIcon name="alert" size={14} color={colors.error} />
          <AppText variant="caption" weight="bold" color={colors.error} style={{ marginLeft: 6, flex: 1 }}>
            {validationError || checkout.error}
          </AppText>
        </View>
      )}

      <RazorpayCheckout
        {...checkout.gatewayProps}
        prefill={{
          name: customer?.name || undefined,
          email: customer?.email || undefined,
          contact: customer?.phone || undefined,
        }}
      />

      {/* Guest Notice Banner */}
      {(!isAuthenticated || customer?.isGuest) && (
        <Pressable
          onPress={() => setShowAuthSheet(true)}
          style={styles.guestNoticeCard}
          accessibilityLabel="Log in or create account to complete order"
        >
          <View style={styles.guestNoticeRow}>
            <AppIcon name="user" size={16} color={colors.accent} />
            <View style={{ flex: 1, marginLeft: 8, minWidth: 0 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8, rowGap: 2 }}>
                <AppText variant="caption" weight="bold" color={colors.primary} style={{ flexShrink: 1 }}>
                  Log In to Complete Order
                </AppText>
                <AppText variant="tiny" weight="bold" color={colors.accent} numberOfLines={1} style={{ flexShrink: 0 }}>
                  Log In / Sign Up →
                </AppText>
              </View>
              <AppText variant="tiny" color={colors.textSecondary} style={{ marginTop: 2 }}>
                Log in or create an account with your mobile number to verify delivery and track live order status.
              </AppText>
            </View>
          </View>
        </Pressable>
      )}

      {/* Confirmed Delivery Destination */}
      <View style={styles.reviewCard}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.badgeRow}>
            <AppIcon name="map-pin" size={13} color={colors.accent} />
            <AppText fixedScale variant="caption" weight="heavy" color={colors.textPrimary} style={styles.badgeText}>
              DELIVERING TO
            </AppText>
          </View>
          <Pressable onPress={() => setShowAddressSheet(true)} hitSlop={8}>
            <AppText variant="caption" weight="bold" color={colors.accent}>
              {formattedAddress ? 'Change' : 'Select'}
            </AppText>
          </Pressable>
        </View>

        {formattedAddress ? (
          <>
            <AppText variant="body" weight="bold" color={colors.textPrimary}>
              {selectedAddress?.label || 'Saved Address'}
              {selectedAddress?.area ? ` • ${selectedAddress.area}` : ''}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} style={styles.addressLine}>
              {formattedAddress}
            </AppText>

            {(receiverName || receiverPhone) && (
              <View style={styles.receiverLine}>
                <AppIcon name="user" size={12} color={colors.textSecondary} />
                <AppText variant="caption" weight="medium" color={colors.textPrimary} style={{ marginLeft: 6 }}>
                  Receiver:{' '}
                  {receiverName ? (
                    <AppText variant="caption" weight="bold" color={colors.textPrimary}>
                      {receiverName}{' '}
                    </AppText>
                  ) : null}
                  {receiverPhone ? (receiverName ? `(+91 ${receiverPhone})` : `+91 ${receiverPhone}`) : ''}
                </AppText>
              </View>
            )}

            {isFarAway && (
              <View style={styles.farAwayWarningLine}>
                <AppIcon name="alert" size={12} color="#D97706" />
                <AppText variant="tiny" color="#92400E" style={{ marginLeft: 6, flex: 1 }}>
                  You are ordering to a different location from where you are now (~{distanceDiffKm} km away).
                </AppText>
              </View>
            )}

            {selectedAddress?.deliveryInstructions ? (
              <AppText variant="tiny" color={colors.textMuted} style={styles.instructionsText}>
                Note: {selectedAddress.deliveryInstructions}
              </AppText>
            ) : null}
          </>
        ) : (
          <Pressable onPress={handleChangeAddress} style={styles.missingAddressRow}>
            <AppText variant="caption" color={colors.textSecondary} style={{ flex: 1 }}>
              No delivery address selected yet. Tap Select to pick or add an address.
            </AppText>
          </Pressable>
        )}
      </View>

      {/* Ordered Meals (Editable Basket) */}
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
                {(item.product?.image || item.product?.imageUrl) && (
                  <Image
                    source={{ uri: item.product.image || item.product.imageUrl }}
                    style={styles.cartDishThumb}
                    resizeMode="cover"
                  />
                )}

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

                <View style={styles.itemInfoCol}>
                  <AppText variant="body" weight="bold" color={colors.textPrimary}>
                    {item.product.name}
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    ₹{unitPrice} each
                  </AppText>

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

                <View style={styles.itemActionCol}>
                  <View style={styles.stepperWrap}>
                    <Pressable onPress={() => decrementItem(itemKey)} style={styles.stepperBtn} hitSlop={6}>
                      <AppText variant="body" weight="bold" color={colors.forestGreen}>
                        -
                      </AppText>
                    </Pressable>
                    <AppText variant="caption" weight="bold" color={colors.forestGreen} style={styles.stepperCount}>
                      {item.quantity}
                    </AppText>
                    <Pressable onPress={() => incrementItem(itemKey)} style={styles.stepperBtn} hitSlop={6}>
                      <AppText variant="body" weight="bold" color={colors.forestGreen}>
                        +
                      </AppText>
                    </Pressable>
                  </View>

                  <PriceText amount={itemTotal} weight="heavy" color={colors.forestGreenDark} style={styles.itemTotalPrice} />
                </View>
              </View>
            </View>
          );
        })}
      </View>

      {/* Coupon / Promo Code Suggestion Card (Inline APPLY + Confetti Celebration) */}
      <View style={styles.couponCard}>
        {appliedCoupon ? (
          <View style={styles.appliedCouponRow}>
            <View style={styles.couponCheckCircle}>
              <AppIcon name="check" size={13} color="#FFFFFF" />
            </View>
            <View style={styles.couponInfo}>
              <AppText variant="body" weight="heavy" color={colors.primary} style={styles.appliedHeadline}>
                {`You saved ₹${
                  Number(discountAmount) % 1 === 0
                    ? Number(discountAmount).toFixed(0)
                    : Number(discountAmount).toFixed(2)
                } with '${appliedCoupon.code}'`}
              </AppText>
              <Pressable
                onPress={() => router.push('/coupon')}
                style={styles.viewAllCouponsLink}
                hitSlop={6}
              >
                <AppText variant="caption" weight="bold" color={colors.textSecondary}>
                  View all coupons
                </AppText>
                <AppIcon name="chevron-right" size={13} color={colors.accent} />
              </Pressable>
            </View>

            <Pressable onPress={removeCoupon} style={styles.removeCouponBtn} hitSlop={6}>
              <AppText variant="caption" weight="bold" color={colors.error}>
                Remove
              </AppText>
            </Pressable>
          </View>
        ) : suggestedCoupon ? (
          <View>
            <View style={styles.suggestedCouponRow}>
              <View style={styles.couponIconCircle}>
                <AppIcon name="tag" size={16} color={colors.accent} />
              </View>
              <View style={styles.couponPromptCol}>
                <AppText variant="body" weight="heavy" color={colors.primary}>
                  {`Save ₹${
                    suggestedCoupon.estimatedSavings % 1 === 0
                      ? suggestedCoupon.estimatedSavings.toFixed(0)
                      : suggestedCoupon.estimatedSavings.toFixed(2)
                  } with '${suggestedCoupon.code}'`}
                </AppText>
                <Pressable
                  onPress={() => router.push('/coupon')}
                  style={styles.viewAllCouponsLink}
                  hitSlop={6}
                >
                  <AppText variant="caption" weight="bold" color={colors.textSecondary}>
                    View all coupons
                  </AppText>
                  <AppIcon name="chevron-right" size={13} color={colors.accent} />
                </Pressable>
              </View>
              <Pressable
                onPress={handleApplySuggestedCoupon}
                disabled={applyingSuggested}
                style={({ pressed }) => [
                  styles.inlineApplyBtn,
                  pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Apply coupon ${suggestedCoupon.code}`}
              >
                <AppText variant="caption" weight="heavy" color={colors.accent}>
                  {applyingSuggested ? '...' : 'APPLY'}
                </AppText>
              </Pressable>
            </View>
            {couponInlineError ? (
              <AppText variant="tiny" weight="bold" color={colors.error} style={{ marginTop: 6 }}>
                {couponInlineError}
              </AppText>
            ) : null}
          </View>
        ) : (
          <Pressable
            onPress={() => router.push('/coupon')}
            style={({ pressed }) => [styles.addCouponRow, pressed && { opacity: 0.8 }]}
          >
            <View style={styles.couponIconCircle}>
              <AppIcon name="tag" size={16} color={colors.accent} />
            </View>
            <View style={styles.couponPromptCol}>
              <AppText variant="body" weight="bold" color={colors.primary}>
                Apply Coupon Code
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {hasAnyCoupons ? 'View all available coupons' : 'Check offers & promo codes'}
              </AppText>
            </View>
            <AppIcon name="chevron-right" size={16} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>

      {/* Aggregate Nutritional Summary */}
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

      {/* Bill / Payment Breakdown Card */}
      <View style={styles.billCard}>
        <AppText variant="caption" weight="heavy" color={colors.textMuted} style={styles.billTitle}>
          PAYMENT SUMMARY (ESTIMATE)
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
            {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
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

        {/* No GST row while the business charges no GST (server rate 0%). */}
        {Number(taxes) > 0 && (
          <View style={styles.billRow}>
            <AppText variant="caption" color={colors.textPrimary}>
              Estimated Taxes (GST {Math.round((useCartStore.getState().billing?.gstRate ?? 0) * 1000) / 10}%)
            </AppText>
            <AppText variant="caption" weight="semibold" color={colors.textPrimary}>
              ₹{taxes}
            </AppText>
          </View>
        )}

        <View style={styles.billDivider} />

        <View style={styles.billTotalRow}>
          <AppText variant="body" weight="heavy" color={colors.forestGreenDark}>
            Total Payable
          </AppText>
          <PriceText amount={grandTotal} variant="title2" weight="heavy" color={colors.forestGreen} />
        </View>

        <View style={styles.disclaimerRow}>
          <AppIcon name="info" size={12} color={colors.textMuted} style={{ marginTop: 2 }} />
          <AppText variant="tiny" color={colors.textMuted} style={styles.demoDisclaimer}>
            Final authoritative tax, packaging and delivery charges are confirmed by the Macra backend server when proceeding to payment.
          </AppText>
        </View>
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
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
  guestNoticeCard: {
    backgroundColor: colors.accentSoft,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(217, 119, 6, 0.25)',
  },
  guestNoticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs + 2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badgeText: {
    marginLeft: 4,
  },
  addressLine: {
    marginTop: 2,
  },
  receiverLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  farAwayWarningLine: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginTop: 8,
  },
  instructionsText: {
    marginTop: 4,
  },
  missingAddressRow: {
    paddingVertical: 4,
  },
  itemsSection: {
    marginBottom: spacing.md,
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
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  addCouponRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  suggestedCouponRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inlineApplyBtn: {
    borderWidth: 1.5,
    borderColor: colors.accent,
    backgroundColor: '#FFF1F7',
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.sm,
    marginLeft: spacing.sm,
    minWidth: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewAllCouponsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 2,
    alignSelf: 'flex-start',
  },
  couponCheckCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm + 2,
    marginTop: 2,
  },
  appliedHeadline: {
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
    alignItems: 'flex-start',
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
  couponActionsCol: {
    alignItems: 'flex-end',
  },
  removeCouponBtn: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
  },
  nutritionSummaryCard: {
    backgroundColor: colors.warmIvory,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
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
  disclaimerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: spacing.sm,
  },
  demoDisclaimer: {
    flex: 1,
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
    ...fontMetrics('micro'),
    marginBottom: 2,
  },
  footerAmount: {
    ...fontMetrics('title1'),
  },
  checkoutBtn: {
    flex: 1,
    maxWidth: 230,
    height: 52,
  },
});
