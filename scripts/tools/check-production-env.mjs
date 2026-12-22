/**
 * Stops an EAS production build when its public environment is wrong, before anything is built or shipped.
 * Runs as the `eas-build-pre-install` hook; EAS passes the profile in EAS_BUILD_PROFILE and the
 * values from eas.json and `eas env` in process.env. Other profiles and local runs are not checked.
 */
import { validateProductionEnv } from '../../src/config/validateProductionEnv.js';

const profile = process.env.EAS_BUILD_PROFILE;
if (profile !== 'production') {
  console.log(`[check-production-env] profile "${profile || 'none'}": not checked.`);
  process.exit(0);
}

const result = validateProductionEnv({
  appEnv: process.env.EXPO_PUBLIC_APP_ENV,
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
  useMocks: process.env.EXPO_PUBLIC_USE_MOCKS,
});

if (result.skipped) {
  console.error('[check-production-env] EXPO_PUBLIC_APP_ENV must be "production" in the production profile.');
  process.exit(1);
}
if (!result.valid) {
  for (const error of result.errors) console.error(`[check-production-env] ${error}`);
  console.error('[check-production-env] Set the values with `eas env:create --environment production`.');
  process.exit(1);
}
console.log(`[check-production-env] OK: API ${process.env.EXPO_PUBLIC_API_URL}`);
