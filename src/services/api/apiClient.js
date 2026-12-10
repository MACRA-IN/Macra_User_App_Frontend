/**
 * Axios API Client Configuration
 * Pre-configured HTTP client for future backend integration.
 * Includes request auth injection, structured error handling, and timeout configurations.
 * Real network calls are bypassed when ENV.useMocks is true.
 */

import axios from 'axios';
import ENV from '../../config/env';
import useCustomerStore from '../../store/useCustomerStore';

const apiClient = axios.create({
  baseURL: ENV.apiUrl,
  timeout: ENV.timeoutMs,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Client-App': 'Macra-Customer-Mobile',
  },
});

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
  return { ...payload, success: body.success, message: body.message, data: payload };
};

// Response Interceptor: Standardize error payloads
apiClient.interceptors.response.use(
  (response) => flattenEnvelope(response.data),
  (error) => {
    const formattedError = {
      message:
        error.response?.data?.error?.message ||
        error.response?.data?.message ||
        error.message ||
        'An unexpected error occurred while communicating with Macra servers.',
      statusCode: error.response?.status || 500,
      code: error.response?.data?.error?.code || error.response?.data?.code || 'NETWORK_OR_SERVER_ERROR',
      details: error.response?.data?.error?.details,
      rawError: error,
    };

    if (formattedError.statusCode === 401) {
      // Auto logout on token expiration only if an authenticated session existed
      const { isAuthenticated, authToken } = useCustomerStore.getState();
      if (isAuthenticated || authToken) {
        useCustomerStore.getState().logout();
      }
    }

    return Promise.reject(formattedError);
  }
);

export default apiClient;

