/**
 * Environment configuration for Macra Mobile App.
 *
 * Security Notice:
 * - Only variables prefixed with EXPO_PUBLIC_ are accessible in client JavaScript.
 * - Private secrets (e.g. payment gateway private keys, database credentials)
 *   must NEVER be included here or sent to the client.
 * - Payment intents and kitchen allocations are securely resolved server-side.
 */

const useMocksEnv = process.env.EXPO_PUBLIC_USE_MOCKS;
const enableMocksEnv = process.env.EXPO_PUBLIC_ENABLE_MOCKS;

const ENV = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api/v1',
  appEnv: process.env.EXPO_PUBLIC_APP_ENV || 'development',
  isDev: (process.env.EXPO_PUBLIC_APP_ENV || 'development') === 'development',
  isProd: process.env.EXPO_PUBLIC_APP_ENV === 'production',
  // Switched by EXPO_PUBLIC_USE_MOCKS (defaults to true in frontend development)
  useMocks: useMocksEnv !== undefined ? useMocksEnv === 'true' : (enableMocksEnv !== 'false'),
  appName: process.env.EXPO_PUBLIC_APP_NAME || 'Macra Food',
  currencySymbol: process.env.EXPO_PUBLIC_CURRENCY_SYMBOL || '₹',
  defaultCity: process.env.EXPO_PUBLIC_DEFAULT_CITY || 'Hyderabad',
  timeoutMs: 15000,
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
