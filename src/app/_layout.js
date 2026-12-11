/**
 * Root Application Layout
 * Configures SafeAreaProvider, StatusBar, and Stack navigation.
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text, Platform } from 'react-native';
import { Stack, useRouter, usePathname } from 'expo-router';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../theme';
import useCustomerStore from '../store/useCustomerStore';
import { useCartStore, hydrateCart } from '../store/useCartStore';
import promotionsService from '../services/api/promotionsService';
import notificationService from '../services/notifications/notificationService';
import networkService from '../services/network/networkService';
import AppIcon from '../components/common/AppIcon';
import { syncAccountData } from '../services/session/accountSync';
import { registerDeviceForPush } from '../services/notifications/devicePushRegistration';

/**
 * Web Authentication & Session Enforcer:
 * - On browser entry or refresh, unauthenticated visitors are automatically routed to /login.
 * - Once logged in, session remains active in-memory across all client navigations.
 * - Browser refresh clears in-memory state and re-enforces login requirement.
 */
function WebAuthSessionGuard() {
  const router = useRouter();
  const pathname = usePathname();
  const isAuthenticated = useCustomerStore((state) => state.isAuthenticated);
  const isGuest = useCustomerStore((state) => state.customer?.isGuest);
  const sessionRestored = useCustomerStore((state) => state.sessionRestored);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !sessionRestored) return;

    const enforceAuth = () => {
      const locPath = window.location.pathname || pathname || '';
      const hash = window.location.hash || '';
      const currentPath = (locPath + hash).toLowerCase();

      // Protected routes that strictly require full authentication (never allowed for guest)
      const isProtectedRoute =
        currentPath.includes('/payment') ||
        currentPath.includes('/order-tracking');

      // Allowed public paths when unauthenticated (before login)
      const isAllowedWithoutAuth =
        currentPath === '/' ||
        currentPath === '' ||
        currentPath.includes('/index') ||
        currentPath.includes('/location-gate') ||
        currentPath.includes('/login') ||
        currentPath.includes('/otp') ||
        currentPath.includes('/register') ||
        currentPath.includes('/welcome') ||
        currentPath.includes('/privacy') ||
        currentPath.includes('/terms');

      // Allowed browsing paths for guest diner (after pressing Skip)
      const isAllowedForGuest =
        isAllowedWithoutAuth ||
        currentPath.includes('/home') ||
        currentPath.includes('/catalogue') ||
        currentPath.includes('/product') ||
        currentPath.includes('/categories') ||
        currentPath.includes('/search') ||
        currentPath.includes('/cart') ||
        currentPath.includes('/checkout') ||
        currentPath.includes('/favourites') ||
        currentPath.includes('/location') ||
        currentPath.includes('/coupon') ||
        currentPath.includes('/profile') ||
        currentPath.includes('/settings') ||
        currentPath.includes('/support') ||
        currentPath.includes('/notifications');

      // 1. If opening or refreshing anywhere while unauthenticated and not in guest mode, play splash first:
      if (!isAuthenticated && !isGuest && !window.__MACRA_SPLASH_SEEN__) {
        if (currentPath !== '/' && currentPath !== '' && !currentPath.includes('/index')) {
          router.replace('/');
        }
      }
      // 2. If guest attempts to access protected routes (profile, checkout, etc.), redirect to login:
      else if ((!isAuthenticated || isGuest) && isProtectedRoute) {
        router.replace('/login');
      }
      // 3. If guest is browsing allowed guest routes, allow them:
      else if (isGuest && isAllowedForGuest) {
        // Allowed to browse freely
      }
      // 4. If neither authenticated nor guest and trying to enter private pages, redirect to login:
      else if (!isAuthenticated && !isAllowedWithoutAuth) {
        router.replace('/login');
      }
    };

    enforceAuth();
  }, [isAuthenticated, isGuest, sessionRestored, pathname, router]);

  return null;
}

export default function RootLayout() {
  const pathname = usePathname();
  // Web: the screen being left is hidden (aria-hidden) while its pressed button still has focus,
  // which browsers block and log. Drop that focus whenever the route changes.
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const el = document.activeElement;
      if (el && el !== document.body && typeof el.blur === 'function') el.blur();
    }
  }, [pathname]);
  const router = useRouter();
  const [isOffline, setIsOffline] = useState(false);

  function OfflineSafeBanner() {
    const insets = useSafeAreaInsets();
    if (!isOffline) return null;
    return (
      <View
        style={[
          layoutStyles.offlineBanner,
          Platform.OS !== 'web' && { paddingTop: Math.max(insets.top + 4, 8) },
        ]}
      >
        <AppIcon name="alert" size={13} color="#FFFFFF" />
        <Text style={layoutStyles.offlineText}>No internet connection. Waiting for network...</Text>
      </View>
    );
  }

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const fontId = 'macra-figma-fonts';
      if (!document.getElementById(fontId)) {
        const link = document.createElement('link');
        link.id = fontId;
        link.rel = 'stylesheet';
        link.href =
          'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800;900&display=swap';
        document.head.appendChild(link);
      }
      const inputResetId = 'macra-input-focus-reset';
      if (!document.getElementById(inputResetId)) {
        const style = document.createElement('style');
        style.id = inputResetId;
        style.textContent = `
          input, textarea, select {
            outline: none !important;
          }
          input:focus, textarea:focus, select:focus,
          input:focus-visible, textarea:focus-visible, select:focus-visible {
            outline: none !important;
            box-shadow: none !important;
          }
          input:-webkit-autofill,
          input:-webkit-autofill:hover,
          input:-webkit-autofill:focus,
          textarea:-webkit-autofill,
          textarea:-webkit-autofill:hover,
          textarea:-webkit-autofill:focus {
            -webkit-box-shadow: 0 0 0 1000px #FFFFFF inset !important;
            box-shadow: 0 0 0 1000px #FFFFFF inset !important;
            -webkit-text-fill-color: inherit !important;
            transition: background-color 5000s ease-in-out 0s;
          }
        `;
        document.head.appendChild(style);
      }
    }
  }, []);

  useEffect(() => {
    // 1. Initialize Firebase Push Notification Service on native platforms only
    // Restore the saved session (SecureStore on native) before the splash decides where to go.
    useCustomerStore
      .getState()
      .restoreSession()
      .then((signedIn) => {
        if (signedIn) syncAccountData().catch(() => {});
      })
      .catch(() => {});

    if (Platform.OS !== 'web') {
      try {
        // Push permission + device registration happen after sign-in (see effect below).
        notificationService.setupListeners({
          onNotificationResponse: (data) => {
            if (data?.campaignId) {
              promotionsService.recordCampaignEvent(data.campaignId, 'OPENED').catch(() => {});
            }
            if (data?.type === 'RIDER_MESSAGE' && data?.orderId) {
              router.push({ pathname: '/order-tracking', params: { orderId: data.orderId, chat: '1' } });
            } else if (data?.orderId) {
              router.push({ pathname: '/order-tracking', params: { orderId: data.orderId } });
            } else if (data?.route) {
              router.push(data.route);
            }
          },
        });
      } catch (_) {}
    }

    // Restore the saved basket (survives restarts and web reloads).
    hydrateCart();

    // Fee rules set by admins (Settings > Taxes & Delivery).
    useCartStore.getState().loadBillingConfig();

    // 2. Network Connectivity (Wi-Fi, Ethernet, Cellular, Offline) Monitor
    let unsubscribeNetwork = () => {};
    try {
      unsubscribeNetwork = networkService.subscribe((status) => {
        setIsOffline(Boolean(status?.isOffline));
      });
    } catch (_) {}

    return () => {
      try {
        notificationService.removeListeners();
        unsubscribeNetwork();
      } catch (_) {}
    };
  }, [router]);

  // Link this device for push notifications once a real (non-guest) customer is signed in.
  const isSignedIn = useCustomerStore((state) => state.isAuthenticated && !state.customer?.isGuest);
  useEffect(() => {
    if (isSignedIn && Platform.OS !== 'web') registerDeviceForPush().catch(() => {});
  }, [isSignedIn]);

  return (
    <SafeAreaProvider>
      <WebAuthSessionGuard />
      <StatusBar style="dark" backgroundColor={colors.background} />
      <OfflineSafeBanner />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="location-gate" />
        <Stack.Screen name="welcome" />
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="otp" />
        <Stack.Screen name="location" />
        <Stack.Screen name="location-pin" />
        <Stack.Screen name="location-complete" />
        <Stack.Screen name="location-checking" />
        <Stack.Screen name="location-success" />
        <Stack.Screen name="location-unavailable" />
        <Stack.Screen name="location-request" />
        <Stack.Screen name="location-request-success" />
        <Stack.Screen name="home" />
        <Stack.Screen name="search" />
        <Stack.Screen name="categories" />
        <Stack.Screen name="catalogue" />
        <Stack.Screen name="product-details" />
        <Stack.Screen name="product-customization" />
        <Stack.Screen name="favourites" />
        <Stack.Screen name="cart" />
        <Stack.Screen name="cart-edit-item" />
        <Stack.Screen name="coupon" />
        <Stack.Screen name="checkout-address" />
        <Stack.Screen name="checkout" />
        <Stack.Screen name="payment-select" />
        <Stack.Screen name="payment-processing" />
        <Stack.Screen name="payment-pending" />
        <Stack.Screen name="payment-success" options={{ gestureEnabled: false }} />
        <Stack.Screen name="payment-failed" />
        <Stack.Screen name="order-confirmation" options={{ gestureEnabled: false }} />
        <Stack.Screen
          name="order-tracking"
          options={({ route }) => ({
            gestureEnabled: route?.params?.fromCheckout !== '1',
          })}
        />
        <Stack.Screen name="orders" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="profile-edit" />
        <Stack.Screen name="addresses" />
        <Stack.Screen name="address-edit" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="notification-preferences" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="support" />
        <Stack.Screen name="support-ticket" />
        <Stack.Screen name="privacy" />
        <Stack.Screen name="terms" />
      </Stack>
    </SafeAreaProvider>
  );
}

const layoutStyles = StyleSheet.create({
  offlineBanner: {
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    gap: 8,
    zIndex: 9999,
  },
  offlineText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});

