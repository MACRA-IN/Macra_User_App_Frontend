/**
 * Environment configuration for Macra Mobile App.
 *
 * Security Notice:
 * - Only variables prefixed with EXPO_PUBLIC_ are accessible in client JavaScript.
 * - Private secrets (e.g. payment gateway private keys, database credentials)
 *   must NEVER be included here or sent to the client.
 * - Payment intents and kitchen allocations are securely resolved server-side.
 */

const ENV = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL || 'https://api.macrafood.com/v1',
  appEnv: process.env.EXPO_PUBLIC_APP_ENV || 'development',
  isDev: (process.env.EXPO_PUBLIC_APP_ENV || 'development') === 'development',
  isProd: process.env.EXPO_PUBLIC_APP_ENV === 'production',
  useMocks: process.env.EXPO_PUBLIC_ENABLE_MOCKS !== 'false', // Default true for Phase 2
  appName: process.env.EXPO_PUBLIC_APP_NAME || 'Macra Food',
  currencySymbol: process.env.EXPO_PUBLIC_CURRENCY_SYMBOL || '₹',
  defaultCity: process.env.EXPO_PUBLIC_DEFAULT_CITY || 'Hyderabad',
  timeoutMs: 15000,
};

export default ENV;

