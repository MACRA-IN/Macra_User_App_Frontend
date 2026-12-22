/**
 * Startup validation for production builds.
 * Call from bootstrap/env checks to fail loudly if EAS production env vars are misconfigured.
 */
export function validateProductionEnv({
  appEnv = process.env.EXPO_PUBLIC_APP_ENV,
  apiUrl = process.env.EXPO_PUBLIC_API_URL,
  useMocks = process.env.EXPO_PUBLIC_USE_MOCKS,
} = {}) {
  if (appEnv !== 'production') {
    return { valid: true, skipped: true, errors: [] };
  }
  const errors = [];
  if (!apiUrl || !/^https:\/\//i.test(String(apiUrl).trim())) {
    errors.push('EXPO_PUBLIC_API_URL must be set to an https:// URL in production builds.');
  }
  if (String(useMocks || '').toLowerCase() !== 'false') {
    errors.push('EXPO_PUBLIC_USE_MOCKS must be "false" in production builds.');
  }
  return { valid: errors.length === 0, skipped: false, errors };
}

export default validateProductionEnv;
