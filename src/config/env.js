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
  apiUrl: process.env.EXPO_PUBLIC_API_URL || 'https://api.34-100-197-170.sslip.io/api/v1',
  appEnv: process.env.EXPO_PUBLIC_APP_ENV || 'development',
  isDev: (process.env.EXPO_PUBLIC_APP_ENV || 'development') === 'development',
  isProd: process.env.EXPO_PUBLIC_APP_ENV === 'production',
  useMocks: false,
  appName: process.env.EXPO_PUBLIC_APP_NAME || 'MACRA',
  supportEmail: process.env.EXPO_PUBLIC_SUPPORT_EMAIL || 'support@macra.in',
  privacyEmail: process.env.EXPO_PUBLIC_PRIVACY_EMAIL || 'privacy@macra.in',
  legalEntity: 'JUNE LABS PRIVATE LIMITED',
  currencySymbol: process.env.EXPO_PUBLIC_CURRENCY_SYMBOL || '₹',
  defaultCity: process.env.EXPO_PUBLIC_DEFAULT_CITY || 'Hyderabad',
  // Map viewport only (where the map opens before GPS/search). Never saved as an address.
  defaultMapCenter: {
    latitude: Number(process.env.EXPO_PUBLIC_DEFAULT_MAP_LAT || 17.385),
    longitude: Number(process.env.EXPO_PUBLIC_DEFAULT_MAP_LNG || 78.4867),
  },
  googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '',
  // Native Google map in the location picker (default on; 'false' keeps the Leaflet map).
  nativeMapFlag: process.env.EXPO_PUBLIC_NATIVE_MAP,
  timeoutMs: 25000,
};

export default ENV;
