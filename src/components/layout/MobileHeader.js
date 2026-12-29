/**
 * MobileHeader Component
 * Streamlined header for mobile and compact viewports.
 * Displays brand mark, current delivery address pill, and live shopping bag count.
 */

import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import colors from '../../theme/colors';
import spacing from '../../theme/spacing';
import radius from '../../theme/radius';
import AppLogo from '../common/AppLogo';
import AppText from '../common/AppText';
import AppIcon from '../common/AppIcon';
import useCustomerStore from '../../store/useCustomerStore';
import useLocationStore from '../../store/useLocationStore';
import useCartStore from '../../store/useCartStore';
import { fontMetrics } from '../../theme/typography';

export default function MobileHeader({
  title,
  showBack = false,
  showLocation = true,
  showCart = true,
  rightAction,
}) {
  const router = useRouter();
  const { selectedLocation, selectedAddress, assignedKitchen } = useCustomerStore();
  const deliveryLocation = useLocationStore((state) => state.deliveryLocation);
  const { getItemCount } = useCartStore();
  const itemCount = getItemCount();

  const addressLabel =
    deliveryLocation
      ? `${deliveryLocation.label || 'Home'} • ${deliveryLocation.area || 'Hyderabad'}`
      : selectedAddress?.buildingName ||
        selectedAddress?.area ||
        selectedLocation?.label ||
        'Select Delivery Location';

  return (
    <View style={styles.headerRoot}>
      <View style={styles.innerRow}>
        {/* Left Side: Back Button or Logo */}
        {showBack ? (
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
            style={styles.iconButton}
            hitSlop={8}
            accessibilityLabel="Go back"
          >
            <AppIcon name="arrow-left" size={20} color={colors.textPrimary} />
          </Pressable>
        ) : (
          <AppLogo size="small" variant="dark" onPress={() => router.push('/home')} />
        )}

        {/* Center: Title or Location Pill */}
        <View style={styles.centerContainer}>
          {title ? (
            <AppText variant="h3" weight="bold" color={colors.textPrimary} numberOfLines={1}>
              {title}
            </AppText>
          ) : showLocation ? (
            <Pressable
              onPress={() => router.push('/addresses')}
              style={styles.locationPill}
              hitSlop={6}
            >
              <AppIcon name="map-pin" size={13} color={colors.accent} />
              <View style={styles.locationTextWrapper}>
                <View style={styles.addressRow}>
                  <AppText variant="tiny" weight="heavy" color={colors.textPrimary} numberOfLines={1}>
                    {addressLabel}
                  </AppText>
                  <AppIcon name="chevron-down" size={10} color={colors.textSecondary} />
                </View>
                <AppText variant="tiny" color={colors.textMuted} numberOfLines={1} style={styles.hubSubtext}>
                  {assignedKitchen?.hubName || 'Macra Cloud Kitchen'}
                </AppText>
              </View>
            </Pressable>
          ) : null}
        </View>

        {/* Right Side: Actions (Cart, Custom Action) */}
        <View style={styles.rightGroup}>
          {rightAction ? (
            rightAction
          ) : showCart ? (
            <Pressable
              onPress={() => router.push('/cart')}
              style={styles.cartButton}
              hitSlop={8}
              accessibilityLabel="View Cart"
            >
              <AppIcon name="shopping-bag" size={20} color={colors.primary} />
              {itemCount > 0 && (
                <View style={styles.cartBadge}>
                  <AppText fixedScale variant="tiny" weight="bold" color={colors.surface} style={styles.badgeText}>
                    {itemCount > 9 ? '9+' : itemCount}
                  </AppText>
                </View>
              )}
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRoot: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    zIndex: 20,
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContainer: {
    flex: 1,
    marginHorizontal: spacing.sm,
    alignItems: 'center',
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingVertical: 4,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderLight,
    maxWidth: '100%',
  },
  locationTextWrapper: {
    marginLeft: 5,
    flexShrink: 1,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  hubSubtext: {
    ...fontMetrics('micro'),
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartButton: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: colors.accent,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    ...fontMetrics('micro'),
  },
});

