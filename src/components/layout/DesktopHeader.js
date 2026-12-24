/**
 * DesktopHeader Component
 * Rich top navigation header designed specifically for desktop and laptop viewports.
 * Features location hub access, search field, main routes, and instant cart access.
 */

import React, { useState } from 'react';
import { View, StyleSheet, Pressable, TextInput, Platform } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import colors from '../../theme/colors';
import spacing from '../../theme/spacing';
import radius from '../../theme/radius';
import shadows from '../../theme/shadows';
import AppLogo from '../common/AppLogo';
import AppText from '../common/AppText';
import AppIcon from '../common/AppIcon';
import useCustomerStore from '../../store/useCustomerStore';
import useLocationStore from '../../store/useLocationStore';
import useCartStore from '../../store/useCartStore';
import { fontMetrics } from '../../theme/typography';

export default function DesktopHeader({ maxWidth = 1280 }) {
  const router = useRouter();
  const pathname = usePathname();
  const { customer, isAuthenticated, selectedLocation, selectedAddress, assignedKitchen, isVegOnly, toggleVegOnly } = useCustomerStore();
  const deliveryLocation = useLocationStore((state) => state.deliveryLocation);
  const { getItemCount, getGrandTotal } = useCartStore();

  const [searchVal, setSearchVal] = useState('');

  const itemCount = getItemCount();
  const grandTotal = getGrandTotal();

  const handleSearchSubmit = () => {
    if (searchVal.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchVal.trim())}`);
    }
  };

  const navLinks = [
    { label: 'Home', route: '/home', icon: 'home' },
    { label: 'Menu', route: '/catalogue', icon: 'utensils' },
    { label: 'Favourites', route: '/favourites', icon: 'heart' },
  ];

  const addressLabel =
    deliveryLocation
      ? `${deliveryLocation.label || 'Home'} • ${deliveryLocation.area || 'Hyderabad'}`
      : selectedAddress?.buildingName ||
        selectedAddress?.area ||
        selectedLocation?.label ||
        'Select Delivery Location';

  return (
    <View style={styles.headerWrapper}>
      <View style={[styles.innerContainer, { maxWidth }]}>
        {/* Left Section: Brand Logo & Delivery Hub Pill */}
        <View style={styles.leftGroup}>
          <AppLogo
            size="medium"
            variant="dark"
            onPress={() => router.push('/home')}
          />

          {/* Location Delivery Selector */}
          <Pressable
            onPress={() => router.push('/addresses')}
            style={styles.locationPill}
            hitSlop={6}
          >
            <AppIcon name="map-pin" size={15} color={colors.accent} />
            <View style={styles.locationMeta}>
              <View style={styles.locationLabelRow}>
                <AppText variant="caption" weight="heavy" color={colors.textPrimary} numberOfLines={1}>
                  {addressLabel}
                </AppText>
                <AppIcon name="chevron-down" size={13} color={colors.textSecondary} />
              </View>
              <AppText variant="tiny" color={colors.accent} weight="bold" numberOfLines={1}>
                {assignedKitchen?.hubName || assignedKitchen?.name || 'Set location'}
              </AppText>
            </View>
          </Pressable>
        </View>

        {/* Center: Search Field & Global Veg Toggle */}
        <View style={styles.searchBar}>
          <AppIcon name="search" size={16} color={colors.textMuted} />
          <TextInput
            placeholder="Search nutritious bowls, keto plates, shakes..."
            placeholderTextColor={colors.textPlaceholder}
            value={searchVal}
            onChangeText={setSearchVal}
            onSubmitEditing={handleSearchSubmit}
            returnKeyType="search"
            style={styles.searchInput}
          />
          {searchVal ? (
            <Pressable onPress={() => setSearchVal('')} hitSlop={6}>
              <AppIcon name="close" size={14} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        {/* Global VEG Mode Switch */}
        <Pressable
          onPress={toggleVegOnly}
          style={({ pressed }) => [
            styles.desktopVegToggle,
            isVegOnly && styles.desktopVegToggleActive,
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

        {/* Right Section: Navigation Links & Cart Button */}
        <View style={styles.rightGroup}>
          {navLinks.map((link) => {
            const isActive = pathname === link.route;
            return (
              <Pressable
                key={link.route}
                onPress={() => {
                  if (link.route === '/orders' && (!isAuthenticated || customer?.isGuest)) {
                    router.push('/login');
                  } else {
                    router.push(link.route);
                  }
                }}
                style={[styles.navLink, isActive && styles.navLinkActive]}
                hitSlop={6}
              >
                <AppIcon
                  name={link.icon}
                  size={15}
                  color={isActive ? colors.accent : colors.textSecondary}
                />
                <AppText
                  variant="caption"
                  weight={isActive ? 'bold' : 'semibold'}
                  color={isActive ? colors.accent : colors.textSecondary}
                >
                  {link.label}
                </AppText>
              </Pressable>
            );
          })}

          {/* Desktop Cart Action Button */}
          <Pressable
            onPress={() => router.push('/cart')}
            style={[styles.cartBtn, itemCount > 0 && styles.cartBtnActive]}
            hitSlop={6}
          >
            <View style={styles.cartIconWrapper}>
              <AppIcon
                name="shopping-bag"
                size={16}
                color={itemCount > 0 ? colors.surface : colors.primary}
              />
              {itemCount > 0 && (
                <View style={styles.cartBadge}>
                  <AppText variant="tiny" weight="heavy" color={colors.surface}>
                    {itemCount}
                  </AppText>
                </View>
              )}
            </View>
            <AppText
              variant="caption"
              weight="bold"
              color={itemCount > 0 ? colors.surface : colors.primary}
            >
              {itemCount > 0 ? `₹${grandTotal}` : 'Cart'}
            </AppText>
          </Pressable>

          {/* Account Profile Shortcut (Last item in header) */}
          <Pressable
            onPress={() => router.push('/profile')}
            style={styles.profileBtn}
            hitSlop={6}
            accessibilityLabel="Profile"
          >
            <AppIcon name="user" size={16} color={colors.primary} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerWrapper: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    ...shadows.subtle,
    zIndex: 100,
  },
  innerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    height: 72,
    alignSelf: 'center',
    width: '100%',
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSecondary,
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  locationMeta: {
    maxWidth: 170,
  },
  locationLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  searchBar: {
    flex: 1,
    maxWidth: 380,
    minWidth: 200,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    height: 42,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginHorizontal: spacing.lg,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.sm,
    ...fontMetrics('caption'),
    color: colors.textPrimary,
    outlineStyle: 'none',
  },
  desktopVegToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.sm + 2,
    height: 38,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    marginRight: spacing.sm,
    ...shadows.card,
  },
  desktopVegToggleActive: {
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
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  navLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    ...Platform.select({
      web: {
        transition: 'background-color 0.15s ease, color 0.15s ease',
      },
    }),
  },
  navLinkActive: {
    backgroundColor: colors.accentSurface,
  },
  profileBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  cartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSecondary,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  cartBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  cartIconWrapper: {
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: colors.accent,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

