/**
 * Location Gate Screen
 * Mandatory doorstep location onboarding gate displayed before login/home.
 *
 * Flow:
 * Splash -> LOCATION GATE (first launch) -> Login (Phone + OTP) -> Home
 *
 * Core Features:
 * 1. Friendly, transparent explanation of why doorstep GPS is essential.
 * 2. Requests FINE + COARSE permissions on Android, When-In-Use on iOS.
 * 3. Android 12+ Approximate handling: prompts user to upgrade to Precise.
 * 4. Hardware GPS OFF detection with native Android enable prompt or Settings redirect.
 * 5. Permanent denial recovery with Open Settings and manual search fallback.
 * 6. Background acquisition trigger: upon grant, kicks off GPS acquisition immediately
 *    so live location is primed before OTP completion.
 * 7. ZERO emojis (100% Lucide vector icons).
 */

import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Linking,
  Platform,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { colors, spacing, radius, typography } from '../theme';
import { AppText, AppIcon, PrimaryButton } from '../components';
import realTimeLocationService from '../services/location/realTimeLocationService';
import useLocationStore from '../store/useLocationStore';
import { fontMetrics } from '../theme/typography';

export default function LocationGateScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isMobile = width <= 480;

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [isCoarseOnly, setIsCoarseOnly] = useState(false);
  const [isPermanentlyDenied, setIsPermanentlyDenied] = useState(false);
  const [isGpsHardwareOff, setIsGpsHardwareOff] = useState(false);

  const setHasCompletedGate = useLocationStore((state) => state.setHasCompletedGate);
  const setPermissionStatus = useLocationStore((state) => state.setPermissionStatus);
  const startBackgroundAcquisition = useLocationStore(
    (state) => state.startBackgroundAcquisition
  );

  const handleRequestPermission = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      setIsCoarseOnly(false);
      setIsPermanentlyDenied(false);
      setIsGpsHardwareOff(false);

      const permRes = await realTimeLocationService.requestPermissions();

      if (permRes.granted) {
        // Permission successfully granted!
        setPermissionStatus('granted');
        setHasCompletedGate(true);

        // Prime high-accuracy GPS in the background immediately
        startBackgroundAcquisition();

        // Continue along launch flow to Login
        router.replace('/login');
        return;
      }

      // Handle Android 12+ Approximate (coarse) permission
      if (permRes.isCoarseOnly) {
        setIsCoarseOnly(true);
        setPermissionStatus('approximate');
        setErrorMsg(
          'Approximate location was selected. Macra requires Precise Location to deliver to your doorstep without phone calls.'
        );
        return;
      }

      // Handle Device GPS Hardware toggle turned off
      if (!permRes.servicesEnabled) {
        setIsGpsHardwareOff(true);
        setErrorMsg(
          'Location services (GPS) are turned off on your device. Please turn on location services to continue.'
        );
        return;
      }

      // Handle Permanent Denial (Don't ask again)
      if (permRes.isPermanentlyDenied) {
        setIsPermanentlyDenied(true);
        setPermissionStatus('blocked');
        setErrorMsg(
          'Location permission was denied. Please allow location access in your device Settings, or search your area manually.'
        );
        return;
      }

      // General denial
      setPermissionStatus('denied');
      setErrorMsg('Location permission is required to deliver your food orders.');
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to request location permission.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenSettings = () => {
    Linking.openSettings();
  };

  const handleManualSearch = () => {
    setHasCompletedGate(true);
    router.replace('/location');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="dark" backgroundColor="#FFFBFC" />
      <ScrollView
        contentContainerStyle={[
          styles.container,
          isMobile && { paddingHorizontal: spacing.lg },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          {/* Visual Header / Brand Emblem */}
          <View style={styles.iconCircle}>
            <AppIcon name="navigation" size={40} color={colors.primary} />
          </View>

          <AppText variant="h2" weight="heavy" color={colors.textPrimary} style={styles.title}>
            We need your precise location
          </AppText>

          <AppText variant="body" color={colors.textSecondary} style={styles.subtitle}>
            To deliver fresh, piping-hot meals to your doorstep or building gate without lost delivery calls.
          </AppText>

          {/* Value Propositions */}
          <View style={styles.benefitsList}>
            <View style={styles.benefitRow}>
              <View style={styles.benefitIconWrap}>
                <AppIcon name="map-pin" size={16} color={colors.primary} />
              </View>
              <View style={styles.benefitTextWrap}>
                <AppText variant="bodySmall" weight="bold" color={colors.textPrimary}>
                  Doorstep Precision
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Your rider reaches your exact apartment tower or villa gate.
                </AppText>
              </View>
            </View>

            <View style={styles.benefitRow}>
              <View style={styles.benefitIconWrap}>
                <AppIcon name="zap" size={16} color={colors.accent} />
              </View>
              <View style={styles.benefitTextWrap}>
                <AppText variant="bodySmall" weight="bold" color={colors.textPrimary}>
                  Freshest Nearby Kitchen
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Dispatched from the optimal Hyderabad cloud kitchen hub.
                </AppText>
              </View>
            </View>

            <View style={styles.benefitRow}>
              <View style={styles.benefitIconWrap}>
                <AppIcon name="shield-check" size={16} color={colors.forestGreen} />
              </View>
              <View style={styles.benefitTextWrap}>
                <AppText variant="bodySmall" weight="bold" color={colors.textPrimary}>
                  Zero Lost Delivery Calls
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  No repeated phone calls asking for landmarks while you work.
                </AppText>
              </View>
            </View>
          </View>

          {/* Approximate Warning Banner */}
          {isCoarseOnly && (
            <View style={styles.warningBox}>
              <AppIcon name="alert" size={18} color="#D97706" />
              <View style={{ flex: 1, marginLeft: 8 }}>
                <AppText variant="caption" weight="bold" color="#B45309">
                  Precise Location Needed
                </AppText>
                <AppText variant="tiny" color="#92400E" style={{ marginTop: 2 }}>
                  Approximate location only gives a 2 km city zone. Please tap below and choose "Precise" on the prompt.
                </AppText>
              </View>
            </View>
          )}

          {/* GPS Hardware Off Alert */}
          {isGpsHardwareOff && (
            <View style={styles.errorBox}>
              <AppIcon name="alert" size={18} color={colors.error} />
              <View style={{ flex: 1, marginLeft: 8 }}>
                <AppText variant="caption" weight="bold" color={colors.error}>
                  Device GPS Is Switched Off
                </AppText>
                <AppText variant="tiny" color={colors.textSecondary} style={{ marginTop: 2 }}>
                  Please turn on location in your device quick settings menu, then tap Retry.
                </AppText>
              </View>
            </View>
          )}

          {/* Permanent Denial Banner */}
          {isPermanentlyDenied && (
            <View style={styles.errorBox}>
              <AppIcon name="alert" size={18} color={colors.error} />
              <View style={{ flex: 1, marginLeft: 8 }}>
                <AppText variant="caption" weight="bold" color={colors.error}>
                  Location Permission Denied
                </AppText>
                <AppText variant="tiny" color={colors.textSecondary} style={{ marginTop: 2 }}>
                  You have disabled location permissions for Macra. Please open Settings to enable it.
                </AppText>
              </View>
            </View>
          )}

          {/* General Error Banner */}
          {errorMsg && !isCoarseOnly && !isGpsHardwareOff && !isPermanentlyDenied && (
            <View style={styles.errorBox}>
              <AppIcon name="alert" size={16} color={colors.error} />
              <AppText variant="caption" color={colors.error} style={{ flex: 1, marginLeft: 8 }}>
                {errorMsg}
              </AppText>
            </View>
          )}

          {/* Primary Action Button */}
          {isPermanentlyDenied ? (
            <PrimaryButton
              title="Open Device Settings"
              onPress={handleOpenSettings}
              style={styles.primaryBtn}
            />
          ) : (
            <PrimaryButton
              title={isCoarseOnly ? 'Choose Precise Location' : isGpsHardwareOff ? 'Retry With GPS On' : 'Allow Precise Location'}
              onPress={handleRequestPermission}
              loading={loading}
              style={styles.primaryBtn}
            />
          )}

          {/* Secondary Manual Fallback */}
          <Pressable
            onPress={handleManualSearch}
            style={({ pressed }) => [
              styles.secondaryLink,
              pressed && { opacity: 0.7 },
            ]}
          >
            <AppText variant="bodySmall" weight="bold" color={colors.textMuted}>
              Search my area manually
            </AppText>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFBFC',
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.xxl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F3E8EE',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FDE8F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
    borderWidth: 2,
    borderColor: '#FFD6E8',
  },
  title: {
    textAlign: 'center',
    marginBottom: spacing.sm,
    ...fontMetrics('title1'),
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  benefitsList: {
    width: '100%',
    backgroundColor: '#FAFAFB',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  benefitIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },
  benefitTextWrap: {
    flex: 1,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FEF3C7',
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    width: '100%',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FEE2E2',
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    width: '100%',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  primaryBtn: {
    width: '100%',
    marginTop: spacing.xs,
  },
  secondaryLink: {
    marginTop: spacing.lg,
    paddingVertical: spacing.xs,
  },
});

