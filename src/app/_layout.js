/**
 * Root Application Layout
 * Configures SafeAreaProvider, StatusBar, and Stack navigation.
 */

import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Text, Platform, Pressable } from 'react-native';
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
import { subscribeOrderSocket } from '../services/socket/orderSocketService';
import useNotificationStore from '../store/useNotificationStore';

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
  const [liveBanner, setLiveBanner] = useState(null);
  const bannerTimerRef = useRef(null);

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

  function LiveOrderBanner() {
    const insets = useSafeAreaInsets();
    if (!liveBanner) return null;
    return (
      <Pressable
        onPress={() => {
          const targetId = liveBanner.orderId;
          const openChat = liveBanner.openChat;
          const targetRoute = liveBanner.route;
          setLiveBanner(null);
          if (targetId) {
            router.push({
              pathname: '/order-tracking',
              params: { orderId: targetId, ...(openChat ? { chat: '1' } : {}) },
            });
          } else if (targetRoute) {
            router.push(targetRoute);
          }
        }}
        style={[layoutStyles.liveBanner, { top: Math.max(insets.top + 8, 12) }]}
      >
        <AppIcon name="bell" size={16} color="#FFFFFF" />
        <View style={{ flex: 1 }}>
          <Text style={layoutStyles.liveBannerTitle} numberOfLines={1}>{liveBanner.title}</Text>
          <Text style={layoutStyles.liveBannerBody} numberOfLines={2}>{liveBanner.body}</Text>
        </View>
        <AppIcon name="chevron-right" size={16} color="#FFFFFF" />
      </Pressable>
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

  // Link this device for push notifications & subscribe to live order status notifications.
  const isSignedIn = useCustomerStore((state) => state.isAuthenticated && !state.customer?.isGuest);
  const alertedMilestonesRef = useRef(new Set());
  useEffect(() => {
    if (!isSignedIn) return undefined;
    if (Platform.OS !== 'web') {
      registerDeviceForPush().catch(() => {});
    } else if (typeof window !== 'undefined') {
      const unlock = () => notificationService.unlockWebAudio();
      window.addEventListener('pointerdown', unlock, { once: true });
      window.addEventListener('keydown', unlock, { once: true });
      if ('Notification' in window && window.Notification.permission === 'default') {
        window.Notification.requestPermission().catch(() => {});
      }
    }

    const STATUS_LABELS = {
      CONFIRMED: ['Order confirmed', 'Kitchen has received your order'],
      ACCEPTED: ['Order accepted', 'Kitchen accepted your order'],
      PREPARING: ['Preparing your order', 'Chef is cooking your meal fresh'],
      READY_FOR_PICKUP: ['Order ready for pickup', 'Your meal is packed and waiting for rider'],
      OUT_FOR_DELIVERY: ['Out for delivery', 'Your rider is on the way with your meal'],
      DELIVERED: ['Delivered Fresh', 'Your order has been delivered'],
      CANCELLED: ['Order cancelled', 'Your order was cancelled'],
    };

    const handleOrderEvt = (payload, fallbackEvent) => {
      const code = payload?.orderCode || payload?.orderId;
      const st = String(payload?.status || (fallbackEvent === 'order:ready' ? 'READY_FOR_PICKUP' : '')).toUpperCase();
      const [title, desc] = STATUS_LABELS[st] || ['Order update', 'Your order status updated'];
      const body = code ? `#${code} · ${desc}` : desc;
      setLiveBanner({ title, body, orderId: payload?.orderId || payload?.orderCode });
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = setTimeout(() => setLiveBanner(null), 5000);

      const dedupeKey = `${payload?.orderId || code || 'ord'}:${st || fallbackEvent}`;
      if (!alertedMilestonesRef.current.has(dedupeKey)) {
        alertedMilestonesRef.current.add(dedupeKey);
        notificationService
          .sendAlert({
            title,
            body,
            data: { orderId: payload?.orderId || payload?.orderCode, status: st },
          })
          .catch(() => {});
      }
      useNotificationStore.getState().fetchNotifications('ALL').catch(() => {});
    };

    const handleChatEvt = (payload) => {
      const msg = payload?.message;
      if (!msg || msg.from === 'me') return;
      const title = payload?.riderName
        ? `Message from ${payload.riderName}`
        : 'Message from your delivery partner';
      const body = String(msg.text || 'New message from rider');
      setLiveBanner({ title, body, orderId: payload?.orderId, openChat: true });
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = setTimeout(() => setLiveBanner(null), 5000);

      const dedupeKey = `chat:${msg.id || msg.clientMessageId || `${payload?.orderId || 'ord'}:${body}`}`;
      if (!alertedMilestonesRef.current.has(dedupeKey)) {
        alertedMilestonesRef.current.add(dedupeKey);
        notificationService
          .sendAlert({
            title,
            body,
            data: { type: 'RIDER_MESSAGE', orderId: payload?.orderId },
          })
          .catch(() => {});
      }
      useNotificationStore.getState().fetchNotifications('ALL').catch(() => {});
    };

    const handleCampaignEvt = (payload) => {
      const title = String(payload?.title || 'Macra Offer');
      const body = String(payload?.body || 'Check out the latest update from Macra.');
      setLiveBanner({ title, body, route: payload?.deepLink || '/notifications' });
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = setTimeout(() => setLiveBanner(null), 5000);

      const dedupeKey = `campaign:${payload?.pushId || payload?.createdAt || payload?.campaignId || title}`;
      if (!alertedMilestonesRef.current.has(dedupeKey)) {
        alertedMilestonesRef.current.add(dedupeKey);
        notificationService
          .sendAlert({
            title,
            body,
            data: {
              type: 'CAMPAIGN',
              campaignId: payload?.campaignId,
              route: payload?.deepLink || '/notifications',
            },
          })
          .catch(() => {});
      }
      useNotificationStore.getState().fetchNotifications('ALL').catch(() => {});
    };

    const unsubs = [
      subscribeOrderSocket('order:created', (p) => handleOrderEvt(p, 'order:created')),
      subscribeOrderSocket('order:paid', (p) => handleOrderEvt(p, 'order:paid')),
      subscribeOrderSocket('order:updated', (p) => handleOrderEvt(p, 'order:updated')),
      subscribeOrderSocket('order:ready', (p) => handleOrderEvt(p, 'order:ready')),
      subscribeOrderSocket('order:cancelled', (p) => handleOrderEvt(p, 'order:cancelled')),
      subscribeOrderSocket('chat:message', handleChatEvt),
      subscribeOrderSocket('campaign:notification', handleCampaignEvt),
    ];
    return () => {
      unsubs.forEach((u) => u?.());
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, [isSignedIn]);

  return (
    <SafeAreaProvider>
      <WebAuthSessionGuard />
      {pathname !== '/home' && <StatusBar style="dark" backgroundColor={colors.background} />}
      <OfflineSafeBanner />
      <LiveOrderBanner />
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
  liveBanner: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: '#111827',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    zIndex: 9998,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  liveBannerTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  liveBannerBody: {
    color: '#F9A8D4',
    fontSize: 12,
    marginTop: 1,
  },
});

