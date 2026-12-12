/**
 * Per-launch flag tracking whether the Splash screen has run in this JS runtime.
 */
let seen = false;

export function hasSeenSplash() {
  if (typeof window !== 'undefined' && window.__MACRA_SPLASH_SEEN__) return true;
  return seen;
}

export function markSplashSeen() {
  seen = true;
  if (typeof window !== 'undefined') {
    window.__MACRA_SPLASH_SEEN__ = true;
  }
}
