/**
 * Axios API Client Configuration
 * Pre-configured HTTP client for live backend integration.
 * Includes request auth injection, structured error handling, and timeout configurations.
 */

import axios from 'axios';
import ENV from '../../config/env';
import useCustomerStore from '../../store/useCustomerStore';
import { loadSession } from '../session/sessionStore';

export const API_BASE_URL = ENV.apiUrl;
export const REFRESH_GRACE_RETRY_MS = 1000;

const apiClient = axios.create({
  baseURL: ENV.apiUrl,
  timeout: ENV.timeoutMs,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Client-App': 'Macra-Customer-Mobile',
  },
});

// Low-network resilience: deduplicate concurrent GET requests and retry ONLY safe idempotent GETs
// on transient network / 502 / 503 / 504 errors. Never retries POST/PUT/PATCH/DELETE (orders/payments).
const inFlightGets = new Map();
const RETRYABLE_STATUSES = new Set([502, 503, 504]);
const MAX_GET_RETRIES = 2;

function safeDisconnectSocket() {
  try {
    const mod = require('../socket/orderSocketService');
    if (typeof mod?.disconnectOrderSocket === 'function') mod.disconnectOrderSocket();
  } catch {}
}

function getDedupeKey(url, config) {
  const params = config?.params ? JSON.stringify(config.params) : '';
  return `${url || ''}?${params}`;
}

const rawGet = apiClient.get.bind(apiClient);
apiClient.get = function dedupedGet(url, config = {}) {
  if (config.skipDedupe) return rawGet(url, config);
  const key = getDedupeKey(url, config);
  if (inFlightGets.has(key)) return inFlightGets.get(key);
  const promise = rawGet(url, config).finally(() => {
    inFlightGets.delete(key);
  });
  inFlightGets.set(key, promise);
  return promise;
};

// Request Interceptor: Attach bearer token if customer is authenticated
apiClient.interceptors.request.use(
  (config) => {
    try {
      const token = useCustomerStore.getState().authToken;
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Store state not yet ready or running outside React context
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// The backend answers { success, data, message }. Repositories were written against flat mock
// shapes (res.kitchen, res.locations, ...), so lift object payload fields to the top level while
// keeping `data` for callers that already read res.data.
const flattenEnvelope = (body) => {
  if (!body || typeof body !== 'object' || !('success' in body) || !('data' in body)) return body;
  const payload = body.data;
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return body;
  // A payload's own message (e.g. "Macra does not deliver here yet.") wins over the envelope's
  // generic "OK"; otherwise screens would show "OK" as an error.
  const message = typeof payload.message === 'string' && payload.message ? payload.message : body.message;
  return { ...payload, success: body.success, message, envelopeMessage: body.message, data: payload };
};

// ---------------------------------------------------------------- token refresh
// Access tokens live 15 minutes. On a 401 we refresh once (refresh tokens are single-use and rotate, so
// concurrent 401s share one in-flight refresh) and replay the request. Only a rejected refresh signs out.
let refreshInFlight = null;

function getRefreshErrorCode(err) {
  return err?.response?.data?.error?.code || err?.response?.data?.code || null;
}

async function performRefreshRequest(refreshToken) {
  const response = await axios.post(`${ENV.apiUrl}/users/auth/refresh`, { refreshToken }, { timeout: ENV.timeoutMs });
  const body = response.data?.data && typeof response.data.data === 'object' ? response.data.data : response.data;
  if (!body?.accessToken || !body?.refreshToken) throw new Error('REFRESH_RESPONSE_INVALID');
  useCustomerStore.getState().setTokens(body.accessToken, body.refreshToken);
  return body.accessToken;
}

export function refreshAccessToken() {
  if (refreshInFlight) return refreshInFlight;
  const { refreshToken } = useCustomerStore.getState();
  if (!refreshToken) return Promise.reject(new Error('NO_REFRESH_TOKEN'));
  refreshInFlight = (async () => {
    try {
      return await performRefreshRequest(refreshToken);
    } catch (err) {
      // Concurrent rotation race: never clear session here. Wait ~1s, re-read newest tokens from
      // secure storage, and retry the refresh once. Only a definitive invalid-token 401 logs out.
      if (getRefreshErrorCode(err) === 'REFRESH_REPLAY_GRACE') {
        await new Promise((resolve) => setTimeout(resolve, REFRESH_GRACE_RETRY_MS));
        const stored = await loadSession().catch(() => null);
        const latestRefresh = stored?.refreshToken || useCustomerStore.getState().refreshToken;
        if (stored?.refreshToken && stored.accessToken) {
          useCustomerStore.getState().setTokens(stored.accessToken, stored.refreshToken);
        }
        if (!latestRefresh) throw err;
        return await performRefreshRequest(latestRefresh);
      }
      throw err;
    }
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

const isAuthEndpoint = (url = '') => /\/users\/auth\/(otp|refresh)/.test(url);

function formatError(error) {
  return {
    message:
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      // The user service returns { error: "text" } for validation failures.
      (typeof error.response?.data?.error === 'string' ? error.response.data.error : null) ||
      (error.code === 'ECONNABORTED' ? 'The request timed out. Check your connection and try again.' : null) ||
      (!error.response ? 'Unable to reach Macra. Check your internet connection.' : null) ||
      error.message ||
      'An unexpected error occurred while communicating with Macra servers.',
    // 0 = no response (offline / timeout): screens show a retry state instead of a server error.
    statusCode: error.response?.status ?? 0,
    code: error.response?.data?.error?.code || error.response?.data?.code || (error.response ? 'SERVER_ERROR' : 'NETWORK_ERROR'),
    details: error.response?.data?.error?.details,
    isNetworkError: !error.response,
    ...(typeof __DEV__ !== 'undefined' && __DEV__ ? { rawError: error } : {}),
  };
}

// Response Interceptor: unwrap envelopes, refresh expired tokens, standardize error payloads
apiClient.interceptors.response.use(
  (response) => flattenEnvelope(response.data),
  async (error) => {
    const original = error.config || {};
    const status = error.response?.status;
    const { isAuthenticated, refreshToken } = useCustomerStore.getState();

    if (status === 401 && isAuthenticated && refreshToken && !original._retried && !isAuthEndpoint(original.url)) {
      original._retried = true;
      try {
        const token = await refreshAccessToken();
        original.headers = { ...(original.headers || {}), Authorization: `Bearer ${token}` };
        return apiClient(original);
      } catch (refreshError) {
        // Only an explicit invalid-token rejection of the refresh token ends the session.
        // REFRESH_REPLAY_GRACE and network blips never log the user out.
        const refreshStatus = refreshError?.response?.status;
        const refreshCode = getRefreshErrorCode(refreshError);
        const isDefinitiveInvalid =
          (refreshStatus === 401 && refreshCode !== 'REFRESH_REPLAY_GRACE') ||
          refreshStatus === 403 ||
          refreshError?.message === 'REFRESH_RESPONSE_INVALID';
        if (isDefinitiveInvalid) {
          safeDisconnectSocket();
          useCustomerStore.getState().logout();
        }
        return Promise.reject(formatError(error));
      }
    }

    if (status === 401 && isAuthenticated && !refreshToken) {
      safeDisconnectSocket();
      useCustomerStore.getState().logout();
    }

    // Retry ONLY idempotent GET requests on transient offline/timeout or 502/503/504 responses.
    const method = String(original.method || '').toLowerCase();
    const retryCount = original._getRetryCount || 0;
    const isTransient = !error.response || RETRYABLE_STATUSES.has(status);
    if (
      method === 'get' &&
      isTransient &&
      retryCount < MAX_GET_RETRIES &&
      !original.signal?.aborted &&
      !original.skipRetry &&
      !isAuthEndpoint(original.url)
    ) {
      original._getRetryCount = retryCount + 1;
      const delayMs = Math.min(2000, 300 * Math.pow(2, retryCount)) + Math.floor(Math.random() * 150);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return apiClient(original);
    }

    return Promise.reject(formatError(error));
  }
);

export default apiClient;

