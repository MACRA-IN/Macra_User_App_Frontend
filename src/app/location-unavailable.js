/**
 * Macra Food — Delivery Unavailable (Screen 6)
 * Handles Scenario 1 (Out of Coverage) and Scenario 2 (Temporarily at Peak Capacity).
 */

import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import {
  ScreenContainer,
  AppText,
  AppIcon,
  PrimaryButton,
  SecondaryButton,
} from '../components';

export default function DeliveryUnavailableScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const isTemporarilyBusy = params.scenario === 'TEMPORARILY_UNAVAILABLE';
  const area = params.area || 'your area';
  const title =
    params.title ||
    (isTemporarilyBusy
      ? 'Kitchens Currently at Peak Capacity'
      : `Delivery Unavailable in ${area}`);
  const message =
    params.message ||
    (isTemporarilyBusy
      ? 'Macra kitchens servicing this zone are temporarily at maximum cooking capacity to preserve meal quality. Please check back in a few minutes.'
      : "Macra doesn't deliver to this neighbourhood yet. We are actively expanding across Hyderabad.");

  const handleRetry = () => {
    router.replace({
      pathname: '/location-checking',
      params: {
        area,
        lat: params.lat,
        lng: params.lng,
      },
    });
  };

  const handleRequestStore = () => {
    router.push({
      pathname: '/location-request',
      params: { area, city: 'Hyderabad' },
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
          {isTemporarilyBusy ? (
            <View style={styles.actionCol}>
              <PrimaryButton
                title="Retry Checking Capacity"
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

      {/* Contextual Card */}
      {isTemporarilyBusy ? (
        <View style={styles.statusCardBusy}>
          <View style={styles.statusHeaderRow}>
            <AppIcon name="clock" size={16} color="#92400E" />
            <AppText variant="body" weight="bold" color="#92400E" style={styles.statusHeaderText}>
              Peak Kitchen Cooking Load
            </AppText>
          </View>
          <AppText variant="caption" color={colors.textPrimary} style={styles.statusCardBody}>
            Macra chefs cook each meal fresh. To guarantee food safety and hot delivery, kitchens
            pause incoming tickets when maximum cooking slots are reached.
          </AppText>
          <View style={styles.etaPill}>
            <AppText variant="tiny" weight="bold" color="#92400E">
              Estimated next slot opening: ~10-15 mins
            </AppText>
          </View>
        </View>
      ) : (
        <View style={styles.statusCardUncovered}>
          <AppText variant="caption" weight="heavy" color={colors.primary} style={styles.coverageTitle}>
            ACTIVE HYDERABAD LAUNCH HUBS:
          </AppText>
          <View style={styles.hubGrid}>
            <View style={styles.hubChip}>
              <AppIcon name="map-pin" size={12} color={colors.accent} />
              <AppText variant="tiny" weight="bold" color={colors.primary} style={{ marginLeft: 4 }}>
                Madhapur Hub
              </AppText>
            </View>
            <View style={styles.hubChip}>
              <AppIcon name="map-pin" size={12} color={colors.accent} />
              <AppText variant="tiny" weight="bold" color={colors.primary} style={{ marginLeft: 4 }}>
                Jubilee Hills Hub
              </AppText>
            </View>
            <View style={styles.hubChip}>
              <AppIcon name="map-pin" size={12} color={colors.accent} />
              <AppText variant="tiny" weight="bold" color={colors.primary} style={{ marginLeft: 4 }}>
                Gachibowli Hub
              </AppText>
            </View>
            <View style={styles.hubChip}>
              <AppIcon name="map-pin" size={12} color={colors.accent} />
              <AppText variant="tiny" weight="bold" color={colors.primary} style={{ marginLeft: 4 }}>
                Banjara Hills Zone
              </AppText>
            </View>
          </View>

          <AppText variant="tiny" color={colors.textMuted} style={styles.expansionNotice}>
            Help us prioritize our next hub! Vote for your locality and we'll notify you when we open.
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

