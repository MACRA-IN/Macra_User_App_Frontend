/**
 * Customer Real-Time Order & Chat Socket.IO Client
 * Connects to macra-server with the authenticated customer JWT,
 * joins the authorized order room (`order:<orderId>`), recovers on reconnect,
 * and cleans up subscriptions automatically.
 */

import { io } from 'socket.io-client';
import ENV from '../../config/env';
import { API_BASE_URL, refreshAccessToken } from '../api/apiClient';
import useCustomerStore from '../../store/useCustomerStore';

let socket = null;
let activeToken = null;
let socketRefreshInFlight = null;
const joinedOrders = new Set();
const eventSubscribers = new Map();
const reconnectHandlers = new Set();
const statusListeners = new Set();
let connectionState = 'disconnected'; // 'disconnected' | 'connecting' | 'connected'

function socketOrigin() {
  const base = String(API_BASE_URL || ENV.apiUrl || '').trim();
  if (!base) return 'https://api.34-100-197-170.sslip.io';
  return base.replace(/\/api\/v\d+\/?$/i, '');
}

function setConnectionState(next) {
  connectionState = next;
  statusListeners.forEach((cb) => {
    try {
      cb(next);
    } catch {}
  });
}

function dispatch(eventName, payload) {
  const listeners = eventSubscribers.get(eventName);
  if (!listeners) return;
  listeners.forEach((cb) => {
    try {
      cb(payload);
    } catch {}
  });
}

export function ensureOrderSocket() {
  const { authToken, isAuthenticated, customer } = useCustomerStore.getState();
  if (!authToken || !isAuthenticated || customer?.isGuest) {
    return null;
  }

  if (socket && activeToken === authToken) {
    if (!socket.connected) {
      setConnectionState('connecting');
      socket.connect();
    }
    return socket;
  }

  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }

  activeToken = authToken;
  setConnectionState('connecting');

  socket = io(socketOrigin(), {
    auth: (cb) => cb({ token: useCustomerStore.getState().authToken }),
    transports: ['polling', 'websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 8000,
  });

  socket.on('connect', () => {
    setConnectionState('connected');
    joinedOrders.forEach((orderId) => {
      socket.emit('join:order', String(orderId));
    });
    reconnectHandlers.forEach((cb) => {
      try {
        cb();
      } catch {}
    });
  });

  socket.on('disconnect', () => {
    setConnectionState('disconnected');
  });

  socket.on('connect_error', (err) => {
    setConnectionState('disconnected');
    const msg = String(err?.message || '').toLowerCase();
    if ((msg.includes('token') || msg.includes('auth')) && !socketRefreshInFlight) {
      const { refreshToken } = useCustomerStore.getState();
      if (!refreshToken) {
        disconnectOrderSocket();
        return;
      }
      socketRefreshInFlight = refreshAccessToken()
        .then((newToken) => {
          activeToken = newToken;
        })
        .catch((refreshError) => {
          const st = refreshError?.response?.status;
          if (st === 401 || st === 403 || refreshError?.message === 'REFRESH_RESPONSE_INVALID') {
            disconnectOrderSocket();
          }
        })
        .finally(() => {
          socketRefreshInFlight = null;
        });
    }
  });

  for (const evt of ['order:created', 'order:paid', 'order:updated', 'order:ready', 'order:cancelled', 'chat:message', 'campaign:notification']) {
    socket.on(evt, (payload) => dispatch(evt, payload));
  }

  return socket;
}

export function joinOrderRoom(orderId) {
  if (!orderId) return;
  const cleanId = String(orderId);
  joinedOrders.add(cleanId);
  const s = ensureOrderSocket();
  if (s?.connected) {
    s.emit('join:order', cleanId);
  }
}

export function leaveOrderRoom(orderId) {
  if (!orderId) return;
  const cleanId = String(orderId);
  joinedOrders.delete(cleanId);
  if (socket?.connected) {
    try {
      socket.emit('leave:order', cleanId);
    } catch {}
  }
}

export function subscribeOrderSocket(eventName, handler) {
  ensureOrderSocket();
  if (!eventSubscribers.has(eventName)) {
    eventSubscribers.set(eventName, new Set());
  }
  eventSubscribers.get(eventName).add(handler);
  return () => {
    eventSubscribers.get(eventName)?.delete(handler);
  };
}

export function onOrderSocketReconnect(handler) {
  ensureOrderSocket();
  reconnectHandlers.add(handler);
  return () => reconnectHandlers.delete(handler);
}

export function disconnectOrderSocket() {
  joinedOrders.clear();
  if (socket) {
    try {
      socket.removeAllListeners();
      socket.disconnect();
    } catch {}
    socket = null;
  }
  activeToken = null;
  setConnectionState('disconnected');
}

export function subscribeSocketStatus(handler) {
  statusListeners.add(handler);
  try {
    handler(connectionState);
  } catch {}
  return () => statusListeners.delete(handler);
}
