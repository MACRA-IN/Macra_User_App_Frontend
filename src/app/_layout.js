/**
 * Root Application Layout
 * Configures SafeAreaProvider, StatusBar, and Stack navigation.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, StyleSheet, Platform, Pressable, Animated, AppState, Image } from 'react-native';
import AppText from '../components/common/AppText';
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
import { hasSeenSplash } from '../services/session/splashState';
import { registerDeviceForPush } from '../services/notifications/devicePushRegistration';
import { subscribeOrderSocket } from '../services/socket/orderSocketService';
import useNotificationStore from '../store/useNotificationStore';
import { validateProductionEnv } from '../config/validateProductionEnv';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { fontAssets, fontStyle, fontMetrics } from '../theme/typography';

// Keep the native splash until the bundled fonts are ready (and the session, briefly),
// so the first screen never flashes in a system font.
SplashScreen.preventAutoHideAsync().catch(() => {});
const SPLASH_SESSION_WAIT_MS = 2500;
const FONT_WAIT_MS = 4000;

// The EAS build already stops on a wrong production environment (scripts/tools/check-production-env.mjs).
// This logs it again at startup for any build made another way; it does not block the app.
const productionEnvCheck = validateProductionEnv();
if (!productionEnvCheck.valid) {
  console.error('[Macra] Production environment is misconfigured:', productionEnvCheck.errors.join(' '));
}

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
    if (!sessionRestored) return;

    const enforceAuth = () => {
      const locPath =
        Platform.OS === 'web' && typeof window !== 'undefined'
          ? window.location.pathname || pathname || ''
          : pathname || '';
      const hash =
        Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.hash || '' : '';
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

      // 1. If opening or reloading unauthenticated before splash finishes, run splash first (Web) or route to login (native)
      if (!isAuthenticated && !isGuest && !hasSeenSplash()) {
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
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const sessionRestored = useCustomerStore((state) => state.sessionRestored);
  const [sessionWaitOver, setSessionWaitOver] = useState(false);
  // Never wait on fonts forever: after FONT_WAIT_MS render with whatever is loaded (system font fallback).
  const [fontWaitOver, setFontWaitOver] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setFontWaitOver(true), FONT_WAIT_MS);
    return () => clearTimeout(t);
  }, []);
  const fontsReady = fontsLoaded || !!fontError || fontWaitOver;
  // Navigation from a notification tap can arrive before the Stack is mounted (cold start):
  // queue it until the navigator exists.
  const navReadyRef = useRef(false);
  const pendingNavRef = useRef(null);
  const navigateWhenReady = useCallback((go) => {
    if (navReadyRef.current) go();
    else pendingNavRef.current = go;
  }, []);
  useEffect(() => {
    if (!fontsReady) return;
    navReadyRef.current = true;
    const go = pendingNavRef.current;
    pendingNavRef.current = null;
    if (go) go();
  }, [fontsReady]);
  useEffect(() => {
    if (fontError) console.warn('[Macra] Bundled fonts failed to load; using system fonts.', fontError?.message);
  }, [fontError]);
  useEffect(() => {
    const t = setTimeout(() => setSessionWaitOver(true), SPLASH_SESSION_WAIT_MS);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (fontsReady && (sessionRestored || sessionWaitOver)) SplashScreen.hideAsync().catch(() => {});
  }, [fontsReady, sessionRestored, sessionWaitOver]);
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
        <AppText style={layoutStyles.offlineText}>No internet connection. Waiting for network...</AppText>
      </View>
    );
  }

  function LiveOrderBanner() {
    const insets = useSafeAreaInsets();
    const slideY = useRef(new Animated.Value(-24)).current;
    const opacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      if (!liveBanner) return;
      slideY.setValue(-24);
      opacity.setValue(0);
      Animated.parallel([
        Animated.spring(slideY, {
          toValue: 0,
          tension: 90,
          friction: 11,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start();
    }, [liveBanner, opacity, slideY]);

    if (!liveBanner) return null;
    // Never cover Checkout while payment is being reviewed/processed.
    if (pathname === '/cart' || pathname === '/payment' || pathname === '/checkout') return null;

    const handleOpen = () => {
      const targetId = liveBanner.orderId;
      const openChat = liveBanner.openChat;
      const targetRoute = liveBanner.route;
      const campaignId = liveBanner.campaignId;
      const notifId = liveBanner.notificationId;
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      setLiveBanner(null);
      if (notifId) {
        useNotificationStore.getState().markAsRead(notifId).catch(() => {});
      }
      if (campaignId) {
        promotionsService.recordCampaignEvent(campaignId, 'CLICKED').catch(() => {});
      }
      if (targetId) {
        router.push({
          pathname: '/order-tracking',
          params: { orderId: targetId, ...(openChat ? { chat: '1' } : {}) },
        });
      } else if (targetRoute) {
        router.push(targetRoute);
      } else {
        router.push('/notifications');
      }
    };

    const handleDismiss = () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      if (liveBanner?.notificationId) {
        useNotificationStore.getState().markAsRead(liveBanner.notificationId).catch(() => {});
      }
      setLiveBanner(null);
    };

    return (
      <Animated.View
        pointerEvents="box-none"
        style={[
          layoutStyles.liveBannerWrap,
          { top: Math.max(insets.top + 8, 12), opacity, transform: [{ translateY: slideY }] },
        ]}
      >
        <View style={layoutStyles.liveBanner} accessibilityRole="alert">
          <Pressable
            onPress={handleOpen}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}
          >
            <View style={[layoutStyles.liveBannerBadge, { paddingHorizontal: 4 }]}>
              <Image
                source={require('../../assets/macra-wordmark.png')}
                style={{ width: 32, height: 14 }}
                resizeMode="contain"
                accessibilityLabel="MACRA"
              />
            </View>
            <View style={layoutStyles.liveBannerContent}>
              <AppText style={layoutStyles.liveBannerEyebrow} numberOfLines={1}>
                {liveBanner.eyebrow || 'MACRA NOTIFICATION'}
              </AppText>
              <AppText style={layoutStyles.liveBannerTitle} numberOfLines={1}>
                {liveBanner.title}
              </AppText>
              <AppText style={layoutStyles.liveBannerBody} numberOfLines={2}>
                {liveBanner.body}
              </AppText>
            </View>
          </Pressable>
          <View style={layoutStyles.liveBannerActions}>
            <Pressable onPress={handleOpen} style={layoutStyles.liveBannerViewBtn} hitSlop={8}>
              <AppText style={layoutStyles.liveBannerViewText}>View</AppText>
            </Pressable>
            <Pressable
              onPress={handleDismiss}
              style={layoutStyles.liveBannerCloseBtn}
              hitSlop={10}
              accessibilityLabel="Dismiss notification"
            >
              <AppIcon name="x" size={14} color="#64748B" />
            </Pressable>
          </View>
        </View>
      </Animated.View>
    );
  }

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      // Fonts are bundled (expo-font registers them on web too); no Google Fonts <link>.
      const inputResetId = 'macra-input-focus-reset';
      if (!document.getElementById(inputResetId)) {
        const style = document.createElement('style');
        style.id = inputResetId;
        style.textContent = `
          input, textarea, select {
            outline: none;
          }
          input:focus:not(:focus-visible), textarea:focus:not(:focus-visible), select:focus:not(:focus-visible) {
            outline: none !important;
            box-shadow: none !important;
          }
          input:focus-visible, textarea:focus-visible, select:focus-visible {
            outline: 2px solid #D81A6A;
            outline-offset: 2px;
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
              navigateWhenReady(() => router.push({ pathname: '/order-tracking', params: { orderId: data.orderId, chat: '1' } }));
            } else if (data?.orderId) {
              navigateWhenReady(() => router.push({ pathname: '/order-tracking', params: { orderId: data.orderId } }));
            } else {
              const target = data?.deepLink || data?.route;
              if (typeof target === 'string' && target.startsWith('/') && !target.startsWith('//')) {
                navigateWhenReady(() => router.push(target));
              }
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
  const seenNotifIdsRef = useRef(new Set());
  const hasSeededNotifsRef = useRef(false);
  const recentTextAlertsRef = useRef(new Map());

  useEffect(() => {
    if (!isSignedIn) {
      hasSeededNotifsRef.current = false;
      seenNotifIdsRef.current.clear();
      return undefined;
    }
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

    const showPopupBanner = (banner) => {
      const sig = `${banner.title || ''}::${banner.body || ''}`;
      recentTextAlertsRef.current.set(sig, Date.now());
      setLiveBanner(banner);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = setTimeout(() => setLiveBanner(null), 6500);
    };

    const STATUS_LABELS = {
      CONFIRMED: ['Order confirmed, payment received', 'Kitchen has received your order'],
      ACCEPTED: ['Order accepted', 'Kitchen accepted your order'],
      PREPARING: ['Preparing your order', 'Chef is cooking your meal fresh'],
      READY_FOR_PICKUP: ['Order ready for pickup', 'Your meal is packed and waiting for rider'],
      RIDER_ASSIGNED: ['Rider assigned', 'A delivery partner is heading to the kitchen'],
      OUT_FOR_DELIVERY: ['Out for delivery', 'Your rider is on the way with your meal'],
      DELIVERED: ['Delivered Fresh', 'Your order has been delivered'],
      CANCELLED: ['Order cancelled', 'Your order was cancelled'],
      DELIVERY_FAILED: ['Delivery attempt failed', 'Please contact support for assistance'],
    };

    const syncUnreadPopup = async () => {
      try {
        await useNotificationStore.getState().fetchNotifications('ALL');
        const list = useNotificationStore.getState().notifications || [];
        if (!hasSeededNotifsRef.current) {
          list.forEach((n) => seenNotifIdsRef.current.add(String(n.id)));
          hasSeededNotifsRef.current = true;
          return;
        }
        const now = Date.now();
        const freshUnread = list.filter((n) => !seenNotifIdsRef.current.has(String(n.id)));
        freshUnread.forEach((n) => seenNotifIdsRef.current.add(String(n.id)));
        const newest = freshUnread.find((n) => !n.isRead);
        if (!newest) return;

        const sig = `${newest.title || ''}::${newest.message || ''}`;
        const prevShownAt = recentTextAlertsRef.current.get(sig) || 0;
        if (now - prevShownAt < 20000) return;

        const dedupeKey = `inbox:${newest.id}`;
        if (alertedMilestonesRef.current.has(dedupeKey)) return;
        alertedMilestonesRef.current.add(dedupeKey);

        showPopupBanner({
          notificationId: newest.id,
          campaignId: newest.campaignId,
          eyebrow: newest.type === 'PROMO' ? 'SPECIAL OFFER' : 'ORDER UPDATE',
          icon: newest.type === 'PROMO' ? 'tag' : newest.type === 'DELIVERY' ? 'truck' : 'bell',
          title: newest.title,
          body: newest.message,
          orderId: newest.orderId,
          route: newest.deepLink || '/notifications',
        });
        if (newest.campaignId) {
          promotionsService.recordCampaignEvent(newest.campaignId, 'OPENED').catch(() => {});
        }
        // Native uses remote push for background/closed and in-app banner for foreground.
        if (Platform.OS === 'web') {
          notificationService
            .sendAlert({
              title: newest.title,
              body: newest.message,
              channelId: newest.type === 'PROMO' ? 'promotions' : 'order-updates',
              data: {
                ...(newest.data || {}),
                notificationId: newest.id,
                orderId: newest.orderId,
                route: newest.deepLink || '/notifications',
              },
            })
            .catch(() => {});
        }
      } catch {}
    };

    syncUnreadPopup();
    const pollId = setInterval(() => {
      if (Platform.OS === 'web' || AppState.currentState === 'active') {
        syncUnreadPopup();
      }
    }, 20000);
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncUnreadPopup();
      }
    });

    const handleOrderEvt = (payload, fallbackEvent) => {
      const code = payload?.orderCode || payload?.orderId;
      const st = String(payload?.status || (fallbackEvent === 'order:ready' ? 'READY_FOR_PICKUP' : '')).toUpperCase();
      // Remove generic "Order update" fallback: ignore PENDING_PAYMENT and unmapped statuses.
      if (!st || st === 'PENDING_PAYMENT' || !STATUS_LABELS[st]) return;
      const [title, desc] = STATUS_LABELS[st];
      const body = code ? `#${code} · ${desc}` : desc;
      const dedupeKey = `${payload?.orderId || code || 'ord'}:${st}`;
      if (alertedMilestonesRef.current.has(dedupeKey)) return;
      alertedMilestonesRef.current.add(dedupeKey);
      showPopupBanner({
        eyebrow: 'LIVE ORDER UPDATE',
        icon: st === 'OUT_FOR_DELIVERY' ? 'truck' : 'package',
        title,
        body,
        orderId: payload?.orderId || payload?.orderCode,
      });

      if (Platform.OS === 'web') {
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
      showPopupBanner({
        eyebrow: 'RIDER MESSAGE',
        icon: 'message-square',
        title,
        body,
        orderId: payload?.orderId,
        openChat: true,
      });

      const dedupeKey = `chat:${msg.id || msg.clientMessageId || `${payload?.orderId || 'ord'}:${body}`}`;
      if (!alertedMilestonesRef.current.has(dedupeKey)) {
        alertedMilestonesRef.current.add(dedupeKey);
        if (Platform.OS === 'web') {
          notificationService
            .sendAlert({
              title,
              body,
              data: { type: 'RIDER_MESSAGE', orderId: payload?.orderId },
            })
            .catch(() => {});
        }
      }
      useNotificationStore.getState().fetchNotifications('ALL').catch(() => {});
    };

    const handleCampaignEvt = (payload) => {
      const title = String(payload?.title || 'Macra Offer');
      const body = String(payload?.body || 'Check out the latest update from Macra.');
      showPopupBanner({
        eyebrow: 'MACRA ALERT',
        icon: 'tag',
        title,
        body,
        campaignId: payload?.campaignId,
        route: payload?.deepLink || '/notifications',
      });
      if (payload?.campaignId) {
        promotionsService.recordCampaignEvent(payload.campaignId, 'OPENED').catch(() => {});
      }

      const dedupeKey = `campaign:${payload?.pushId || payload?.createdAt || payload?.campaignId || title}`;
      if (!alertedMilestonesRef.current.has(dedupeKey)) {
        alertedMilestonesRef.current.add(dedupeKey);
        if (Platform.OS === 'web') {
          notificationService
            .sendAlert({
              title,
              body,
              channelId: 'promotions',
              data: {
                type: 'CAMPAIGN',
                campaignId: payload?.campaignId,
                route: payload?.deepLink || '/notifications',
              },
            })
            .catch(() => {});
        }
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
      clearInterval(pollId);
      appStateSub?.remove?.();
      unsubs.forEach((u) => u?.());
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, [isSignedIn]);

  // Native splash stays up until the fonts are registered (all hooks above have run).
  if (!fontsReady) return null;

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

export function ErrorBoundary({ error, retry }) {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: '#F6F4F8',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <AppText style={{ ...fontStyle('title2', 700), color: '#14121F', marginBottom: 8 }}>
        Something went wrong
      </AppText>
      <AppText
        style={{
          ...fontMetrics('callout'),
          color: '#5E5A6E',
          textAlign: 'center',
          marginBottom: 20,
          maxWidth: 320,
        }}
      >
        {error?.message || 'An unexpected error occurred. Please try again.'}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Try again"
        onPress={retry}
        style={{
          backgroundColor: '#D90F6E',
          paddingHorizontal: 22,
          paddingVertical: 12,
          borderRadius: 12,
        }}
      >
        <AppText style={{ ...fontStyle('callout', 700), color: '#FFFFFF' }}>Try again</AppText>
      </Pressable>
    </View>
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
    ...fontStyle('caption', 600),
  },
  liveBannerWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 9998,
    alignItems: 'center',
  },
  liveBanner: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#FFCAE4',
    borderLeftWidth: 4,
    borderLeftColor: '#FF2B85',
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 12,
  },
  liveBannerBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF1F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveBannerContent: {
    flex: 1,
  },
  liveBannerEyebrow: {
    color: '#FF2B85',
    ...fontStyle('micro', 700),
    marginBottom: 1,
  },
  liveBannerTitle: {
    color: '#0F172A',
    ...fontStyle('callout', 700),
  },
  liveBannerBody: {
    color: '#475569',
    ...fontMetrics('caption'),
    marginTop: 2,
  },
  liveBannerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveBannerViewBtn: {
    backgroundColor: '#FF2B85',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  liveBannerViewText: {
    color: '#FFFFFF',
    ...fontStyle('caption', 700),
  },
  liveBannerCloseBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

