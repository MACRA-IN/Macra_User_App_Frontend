/**
 * JS Wrapper for Native iOS Live Activities (ActivityKit + Dynamic Island).
 * Gracefully no-ops on Web, Android, and Expo Go when the native WidgetKit/ActivityKit
 * module is not compiled into the binary; synchronizes APNs live-activity tokens with macra-server
 * when running inside a native iOS dev/production build.
 */
import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import apiClient from '../api/apiClient';

// Disabled for v1.0 until a real WidgetKit Extension target is provisioned in Xcode / EAS (see docs/live-activity-v1.1.md).
const LIVE_ACTIVITY_ENABLED = false;
const NativeLiveActivity = LIVE_ACTIVITY_ENABLED ? NativeModules?.MacraLiveActivityModule || null : null;
const startedOrders = new Set();
let pushListenerRegistered = false;

function ensureTokenListener() {
  if (pushListenerRegistered || Platform.OS !== 'ios' || !NativeLiveActivity) return;
  pushListenerRegistered = true;
  try {
    const emitter = new NativeEventEmitter(NativeLiveActivity);
    emitter.addListener('onLiveActivityPushToken', async (evt) => {
      if (!evt?.orderId || !evt?.pushToken) return;
      try {
        await apiClient.post(`/orders/${encodeURIComponent(evt.orderId)}/live-activity`, {
          pushToken: evt.pushToken,
          activityId: evt.activityId || undefined,
          bundleId: 'com.macra.food',
        });
      } catch {
        // Best-effort token registration; local activity updates still continue.
      }
    });
  } catch {
    // Native event emitter unavailable in test/Expo Go runtimes.
  }
}

export async function isLiveActivitySupported() {
  if (Platform.OS !== 'ios' || !NativeLiveActivity?.isSupported) return false;
  try {
    return Boolean(await NativeLiveActivity.isSupported());
  } catch {
    return false;
  }
}

const STAGE_INDEX = {
  CONFIRMED: 0,
  ACCEPTED: 0,
  PREPARING: 1,
  READY_FOR_PICKUP: 2,
  OUT_FOR_DELIVERY: 3,
  DELIVERED: 4,
};

const LABELS = {
  CONFIRMED: 'Order Confirmed',
  ACCEPTED: 'Kitchen Accepted',
  PREPARING: 'Preparing Your Order',
  READY_FOR_PICKUP: 'Ready for Pickup',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered Fresh',
};

export async function syncOrderLiveActivity(order, tracking = null) {
  if (Platform.OS !== 'ios' || !NativeLiveActivity || !order?.id) return false;
  const supported = await isLiveActivitySupported();
  if (!supported) return false;

  ensureTokenListener();
  const status = String(order.status || 'CONFIRMED').toUpperCase();
  if (status === 'DELIVERED' || status === 'CANCELLED' || status === 'DELIVERY_FAILED') {
    return endOrderLiveActivity(order.id);
  }

  const payload = {
    orderId: String(order.id),
    orderCode: String(order.displayCode || order.orderCode || order.id),
    kitchenName: String(order.kitchenName || tracking?.kitchenLocation?.name || 'Macra Kitchen'),
    status,
    stageIndex: STAGE_INDEX[status] ?? 0,
    statusLabel: LABELS[status] || 'Tracking Order',
    subtitle:
      status === 'OUT_FOR_DELIVERY' && tracking?.rider?.name
        ? `${tracking.rider.name} is on the way`
        : String(order.kitchenName || 'Macra Kitchen'),
    etaMinutes:
      tracking?.estimatedDeliveryMinutes ?? order?.estimatedDeliveryMinutes ?? null,
    distanceKm: tracking?.route?.distanceKm ?? tracking?.distanceKm ?? null,
    riderName: tracking?.rider?.name || order?.riderName || null,
  };

  try {
    if (!startedOrders.has(payload.orderId)) {
      const res = await NativeLiveActivity.startOrderActivity(payload);
      if (res?.started) {
        startedOrders.add(payload.orderId);
      }
      return Boolean(res?.started);
    }
    await NativeLiveActivity.updateOrderActivity(payload);
    return true;
  } catch {
    return false;
  }
}

export async function endOrderLiveActivity(orderId) {
  if (Platform.OS !== 'ios' || !NativeLiveActivity || !orderId) return false;
  startedOrders.delete(String(orderId));
  try {
    await NativeLiveActivity.endOrderActivity(String(orderId));
    await apiClient.delete(`/orders/${encodeURIComponent(String(orderId))}/live-activity`).catch(() => {});
    return true;
  } catch {
    return false;
  }
}
