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

    // Step progression simulation
    const timer1 = setTimeout(() => setActiveStep(1), 800);
    const timer2 = setTimeout(() => setActiveStep(2), 1700);
    const timer3 = setTimeout(() => runServiceabilityCheck(), 2500);

    return () => {
      pulseLoop.stop();
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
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

      if (result.isServiceable && result.status === 'ASSIGNED') {
        // Save assigned kitchen to store
        setAssignedKitchen(result.kitchen);

        router.replace({
          pathname: '/location-success',
          params: {
            kitchenId: result.kitchen.id,
            kitchenName: result.kitchen.name,
            hubName: result.kitchen.hubName,
            deliveryMins: (result.estimatedDeliveryMinutes || 25).toString(),
            area: locationPayload.area || 'Hyderabad',
            addressLine: params.addressLine || selectedLocation?.addressLine,
          },
        });
      } else {
        // Unavailable (Scenario 1: OUT_OF_COVERAGE or Scenario 2: TEMPORARILY_UNAVAILABLE)
        router.replace({
          pathname: '/location-unavailable',
          params: {
            scenario: result.status,
            title: result.title,
            message: result.message,
            area: locationPayload.area || 'Hyderabad',
          },
        });
      }
    } catch (err) {
      router.replace({
        pathname: '/location-unavailable',
        params: {
          scenario: 'OUT_OF_COVERAGE',
          title: 'Serviceability Check Error',
          message: 'Unable to verify kitchen serviceability at this time. Please retry.',
          area: params.area || 'Hyderabad',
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

