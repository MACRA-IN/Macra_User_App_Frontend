/**
 * Macra Food — Delivery Unavailable (Screen 6)
 * Handles Scenario 1 (Out of Coverage) and Scenario 2 (Temporarily at Peak Capacity).
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
  PrimaryButton,
  SecondaryButton,
} from '../components';
import ComingSoonCoverageView from '../components/location/ComingSoonCoverageView';
import useLocationStore from '../store/useLocationStore';

export default function DeliveryUnavailableScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const deliveryLocation = useLocationStore((state) => state.deliveryLocation);

  const isTemporarilyBusy = params.scenario === 'TEMPORARILY_UNAVAILABLE';
  const isCheckFailed = params.scenario === 'CHECK_FAILED';
  const isClosed = params.reason === 'KITCHEN_CLOSED';

  // Section 1 & 13: Only display Coming Soon when the location is confirmed outside delivery coverage.
  if (!isTemporarilyBusy && !isCheckFailed) {
    const outOfCoverageLocation = {
      area: params.area || deliveryLocation?.area || deliveryLocation?.label || '',
      city: params.city || deliveryLocation?.city || '',
      state: params.state || deliveryLocation?.state || '',
      pincode: params.pincode || deliveryLocation?.pincode || '',
      formattedAddress:
        params.addressLine ||
        deliveryLocation?.formattedAddress ||
        deliveryLocation?.addressLine ||
        '',
      latitude: params.lat ? Number(params.lat) : deliveryLocation?.latitude ?? null,
      longitude: params.lng ? Number(params.lng) : deliveryLocation?.longitude ?? null,
    };
    return <ComingSoonCoverageView location={outOfCoverageLocation} />;
  }
  const area = params.area || 'your area';
  const title =
    params.title ||
    (isCheckFailed
      ? 'Could not check your location'
      : isTemporarilyBusy
        ? (isClosed ? 'Kitchen Closed Right Now' : 'Kitchens Currently at Peak Capacity')
        : `Delivery Unavailable in ${area}`);
  const baseMessage =
    params.message ||
    (isCheckFailed
      ? 'We could not verify delivery for this location right now. Please try again.'
      : isTemporarilyBusy
        ? 'The Macra kitchen for this area is not taking orders right now. Please check back shortly.'
        : "Macra doesn't deliver to this neighbourhood yet. Tell us and we'll prioritise it as we expand.");
  const message = baseMessage; // opening time, when known, is shown in the card below

  const handleRetry = () => {
    router.replace({
      pathname: '/location-checking',
      params: {
        area: params.area || '',
        lat: params.lat,
        lng: params.lng,
      },
    });
  };

  const handleRequestStore = () => {
    router.push({
      pathname: '/location-request',
      params: { area: params.area || '', lat: params.lat || '', lng: params.lng || '' },
    });
  };

  const handleChooseAnother = () => {
    router.replace('/location');
  };

  return (
    <ScreenContainer
      scrollable
      safeArea
      contentContainerStyle={styles.container}
      footer={
        <View style={styles.footer}>
          {isTemporarilyBusy || isCheckFailed ? (
            <View style={styles.actionCol}>
              <PrimaryButton
                title={isCheckFailed ? "Try Again" : "Check Again"}
                onPress={handleRetry}
                size="large"
                style={styles.primaryBtn}
              />
              <SecondaryButton
                title="Choose Another Location"
                onPress={handleChooseAnother}
                size="large"
              />
            </View>
          ) : (
            <View style={styles.actionCol}>
              <PrimaryButton
                title="Request Macra Store in Your Area"
                onPress={handleRequestStore}
                size="large"
                style={styles.primaryBtn}
              />
              <SecondaryButton
                title="Choose Another Location"
                onPress={handleChooseAnother}
                size="large"
              />
            </View>
          )}
        </View>
      }
    >
      {/* Icon Graphic */}
      <View style={styles.iconContainer}>
        <View
          style={[
            styles.iconCircle,
            isTemporarilyBusy ? styles.iconCircleBusy : styles.iconCircleUncovered,
          ]}
        >
          <AppIcon
            name={isTemporarilyBusy ? 'utensils' : 'map-pin'}
            size={36}
            color={isTemporarilyBusy ? colors.accent : colors.secondary}
          />
        </View>
      </View>

      {/* Headings */}
      <AppText variant="title1" weight="heavy" color={colors.primary} style={styles.title}>
        {title}
      </AppText>
      <AppText variant="body" color={colors.textSecondary} style={styles.subtitle}>
        {message}
      </AppText>

      {/* Contextual Card (only facts the server returned; no invented ETAs or hub lists) */}
      {isCheckFailed ? null : isTemporarilyBusy ? (
        <View style={styles.statusCardBusy}>
          <View style={styles.statusHeaderRow}>
            <AppIcon name="clock" size={16} color="#92400E" />
            <AppText variant="body" weight="bold" color="#92400E" style={styles.statusHeaderText}>
              {isClosed ? 'Kitchen closed' : 'Ordering paused'}
            </AppText>
          </View>
          <AppText variant="caption" color={colors.textPrimary} style={styles.statusCardBody}>
            Your address is inside our delivery area. The kitchen is not taking new orders right now.
          </AppText>
          {params.opensAt ? (
            <View style={styles.etaPill}>
              <AppText variant="tiny" weight="bold" color="#92400E">
                Opens at {params.opensAt}
              </AppText>
            </View>
          ) : null}
        </View>
      ) : (
        <View style={styles.statusCardUncovered}>
          <AppText variant="tiny" color={colors.textMuted} style={styles.expansionNotice}>
            Help us prioritise our next kitchen: request your locality and we'll notify you when we open.
          </AppText>
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxl,
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: spacing.lg,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconCircleUncovered: {
    backgroundColor: '#FEE2E2',
    borderWidth: 2,
    borderColor: '#FCA5A5',
  },
  iconCircleBusy: {
    backgroundColor: '#FEF3C7',
    borderWidth: 2,
    borderColor: '#FCD34D',
  },
  title: {
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: spacing.xl,
    lineHeight: 22,
    paddingHorizontal: spacing.sm,
  },
  statusCardBusy: {
    width: '100%',
    backgroundColor: '#FFFBEB',
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: spacing.lg,
  },
  statusHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  statusHeaderText: {
    marginLeft: spacing.xs,
  },
  statusCardBody: {
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  etaPill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
  },
  statusCardUncovered: {
    width: '100%',
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
  },
  coverageTitle: {
    marginBottom: spacing.sm,
  },
  hubGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    marginBottom: spacing.md,
  },
  hubChip: {
    backgroundColor: colors.sageGreenLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.sageGreenMedium,
  },
  expansionNotice: {
    lineHeight: 16,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.cardBackground,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  actionCol: {
    gap: spacing.sm,
  },
  primaryBtn: {
    marginBottom: 0,
  },
});

