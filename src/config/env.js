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
  firebase: {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || 'AIzaSyAG3hxwVcOhF8PscVRzjBHCZ7Z_C9Y6bqk',
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'macra-9e48d.firebaseapp.com',
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'macra-9e48d',
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || 'macra-9e48d.firebasestorage.app',
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '8080797498',
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '1:8080797498:web:27904c92a45834616c2a03',
  },
};

export default ENV;
