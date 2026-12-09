/**
 * Root Application Layout
 * Configures SafeAreaProvider, StatusBar, and Stack navigation.
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text, Platform } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../theme';
import useCustomerStore from '../store/useCustomerStore';
import { useCartStore } from '../store/useCartStore';
import promotionsService from '../services/api/promotionsService';
import notificationService from '../services/notifications/notificationService';
import networkService from '../services/network/networkService';
import AppIcon from '../components/common/AppIcon';

/**
 * Web Authentication & Session Enforcer:
 * - On browser entry or refresh, unauthenticated visitors are automatically routed to /login.
 * - Once logged in, session remains active in-memory across all client navigations.
 * - Browser refresh clears in-memory state and re-enforces login requirement.
 */
function WebAuthSessionGuard() {
  const router = useRouter();
  const isAuthenticated = useCustomerStore((state) => state.isAuthenticated);
  const isGuest = useCustomerStore((state) => state.customer?.isGuest);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const enforceAuth = () => {
      const pathname = window.location.pathname || '';
      const hash = window.location.hash || '';
      const currentPath = (pathname + hash).toLowerCase();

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
  }, [isAuthenticated, isGuest, router]);

  return null;
}

export default function RootLayout() {
  const router = useRouter();
  const [isOffline, setIsOffline] = useState(false);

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
    }
  }, []);

  useEffect(() => {
    // 1. Initialize Firebase Push Notification Service on native platforms only
    if (Platform.OS !== 'web') {
      try {
        notificationService.registerForPushNotificationsAsync().then((res) => {
          if (res?.success && res?.pushToken) {
            console.log('[Macra Push] Registered with token:', res.pushToken);
          }
        });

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

  return (
    <SafeAreaProvider>
      <WebAuthSessionGuard />
      <StatusBar style="dark" backgroundColor={colors.background} />
      {isOffline && (
        <View style={layoutStyles.offlineBanner}>
          <AppIcon name="alert" size={13} color="#FFFFFF" />
          <Text style={layoutStyles.offlineText}>No internet connection. Waiting for network...</Text>
        </View>
      )}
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
        <Stack.Screen name="payment-success" />
        <Stack.Screen name="payment-failed" />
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

