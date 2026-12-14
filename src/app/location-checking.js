/**
 * Macra Food — Checking Neighbourhood (Screen 4)
 * Multi-step animated verification analyzing Hyderabad serviceability and kitchen allocation.
 */

import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, Animated, Easing, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, radius } from '../theme';
import { animeEasings } from '../theme/motion';
import { ScreenContainer, AppText, AppLogo, AppIcon } from '../components';
import kitchenRepository from '../repositories/kitchenRepository';
import useCustomerStore from '../store/useCustomerStore';

const CHECK_STEPS = [
  'Validating delivery coordinates & doorstep precision',
  'Verifying active Hyderabad delivery zones',
  'Evaluating Macra kitchen cooking capacity & dispatch load',
];

export default function CheckingNeighbourhoodScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { setAssignedKitchen, selectedLocation } = useCustomerStore();

  const [activeStep, setActiveStep] = useState(0);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Pulse animation powered by Anime.js inOutSine
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 900,
          easing: animeEasings.inOutSine,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          easing: animeEasings.inOutSine,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    pulseLoop.start();

    // Run serviceability check immediately; advance visual steps alongside real request
    const timer1 = setTimeout(() => setActiveStep(1), 250);
    const timer2 = setTimeout(() => setActiveStep(2), 550);
    runServiceabilityCheck();

    return () => {
      pulseLoop.stop();
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, []);

  const runServiceabilityCheck = async () => {
    try {
      const locationPayload = {
        id: params.id || selectedLocation?.id,
        latitude: params.lat ? parseFloat(params.lat) : selectedLocation?.latitude,
        longitude: params.lng ? parseFloat(params.lng) : selectedLocation?.longitude,
        area: params.area || selectedLocation?.area,
        label: params.addressLine || selectedLocation?.label,
        isKitchenBusy: params.isKitchenBusy === 'true',
        isServiceable: params.isServiceable !== 'false',
      };

      const result = await kitchenRepository.evaluateKitchenServiceability(locationPayload);
      const areaLabel = locationPayload.area || '';

      if (result.isServiceable && result.status === 'ASSIGNED') {
        // Save assigned kitchen to store
        setAssignedKitchen(result.kitchen);

        router.replace({
          pathname: '/location-success',
          params: {
            kitchenId: result.kitchen.id,
            kitchenName: result.kitchen.name,
            hubName: result.kitchen.hubName,
            // Only show an ETA the backend actually computed from the service zone.
            deliveryMins: result.estimatedDeliveryMinutes != null ? String(result.estimatedDeliveryMinutes) : '',
            area: areaLabel,
            addressLine: params.addressLine || selectedLocation?.addressLine,
          },
        });
      } else {
        // OUTSIDE_SERVICE_AREA → expansion request; KITCHEN_CLOSED / ORDERING_PAUSED → temporary.
        router.replace({
          pathname: '/location-unavailable',
          params: {
            scenario: result.temporarilyUnavailable ? 'TEMPORARILY_UNAVAILABLE' : 'OUT_OF_COVERAGE',
            reason: result.reason || result.status || '',
            title: result.title,
            message: result.message,
            opensAt: result.opensAt || '',
            area: areaLabel,
            city: params.city || selectedLocation?.city || '',
            pincode: params.pincode || selectedLocation?.pincode || '',
            addressLine: params.addressLine || selectedLocation?.addressLine || selectedLocation?.formattedAddress || '',
            lat: locationPayload.latitude != null ? String(locationPayload.latitude) : '',
            lng: locationPayload.longitude != null ? String(locationPayload.longitude) : '',
          },
        });
      }
    } catch (err) {
      // A failed request is not proof the area is unserviceable: offer a retry, not an expansion request.
      router.replace({
        pathname: '/location-unavailable',
        params: {
          scenario: 'CHECK_FAILED',
          title: 'Could not check your location',
          message: err?.isNetworkError
            ? 'You appear to be offline. Check your connection and try again.'
            : 'We could not verify delivery for this location right now. Please try again.',
          area: params.area || '',
          lat: params.lat || '',
          lng: params.lng || '',
        },
      });
    }
  };

  return (
    <ScreenContainer
      safeArea
      contentContainerStyle={styles.container}
    >
      <View style={styles.content}>
        {/* Radar Pulse Animation with Logo */}
        <View style={styles.radarContainer}>
          <Animated.View
            style={[
              styles.radarRingOuter,
              { transform: [{ scale: pulseAnim }], opacity: 0.25 },
            ]}
          />
          <Animated.View
            style={[
              styles.radarRingMiddle,
              { transform: [{ scale: pulseAnim }], opacity: 0.5 },
            ]}
          />
          <View style={styles.radarCore}>
            <AppLogo size="small" />
          </View>
        </View>

        {/* Headline */}
        <AppText variant="hero" weight="heavy" color={colors.forestGreen} style={styles.title}>
          Checking Neighbourhood
        </AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.subtitle}>
          Connecting {params.area || 'your area'} to the optimal Macra Kitchen hub...
        </AppText>

        {/* Multi-step Verification Checklist */}
        <View style={styles.checklistCard}>
          {CHECK_STEPS.map((stepText, index) => {
            const isCompleted = activeStep > index;
            const isCurrent = activeStep === index;

            return (
              <View key={stepText} style={styles.stepRow}>
                <View
                  style={[
                    styles.stepBadge,
                    isCompleted && styles.stepBadgeDone,
                    isCurrent && styles.stepBadgeActive,
                  ]}
                >
                  {isCompleted ? (
                    <AppIcon name="check" size={13} color="#FFFFFF" />
                  ) : (
                    <AppText
                      variant="caption"
                      weight="bold"
                      color={isCurrent ? colors.primary : colors.textMuted}
                    >
                      {index + 1}
                    </AppText>
                  )}
                </View>
                <AppText
                  variant="caption"
                  weight={isCurrent ? 'bold' : 'medium'}
                  color={
                    isCompleted
                      ? colors.forestGreen
                      : isCurrent
                      ? colors.textPrimary
                      : colors.textMuted
                  }
                  style={styles.stepLabel}
                >
                  {stepText}
                </AppText>
              </View>
            );
          })}
        </View>

        <View style={styles.footerNote}>
          <AppText variant="tiny" color={colors.textMuted} align="center">
            Macra prepares each meal fresh to order at your local dedicated cloud kitchen.
          </AppText>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  content: {
    alignItems: 'center',
  },
  radarContainer: {
    width: 140,
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
    position: 'relative',
  },
  radarRingOuter: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: colors.sageGreen,
  },
  radarRingMiddle: {
    position: 'absolute',
    width: 95,
    height: 95,
    borderRadius: 47.5,
    backgroundColor: colors.sageGreenMedium,
  },
  radarCore: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.sageGreenLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.forestGreen,
  },
  title: {
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  checklistCard: {
    width: '100%',
    backgroundColor: colors.cardBackground,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  stepBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  stepBadgeActive: {
    backgroundColor: colors.sageGreenLight,
    borderWidth: 1.5,
    borderColor: colors.forestGreen,
  },
  stepBadgeDone: {
    backgroundColor: colors.forestGreen,
  },
  stepLabel: {
    flex: 1,
  },
  footerNote: {
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
});

