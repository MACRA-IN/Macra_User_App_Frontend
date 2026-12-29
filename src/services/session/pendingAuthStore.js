/**
 * In-memory store for transient sign-in / registration state between
 * /login or /register and /otp.
 *
 * Keeps phone number, name, email, gender, and redirect targets OUT of
 * URL query strings, browser history, Referer headers, cookies, and localStorage.
 */

let pendingAuth = null;

export function setPendingAuth(data) {
  if (!data || typeof data !== 'object') {
    pendingAuth = null;
    return;
  }
  pendingAuth = {
    phone: typeof data.phone === 'string' ? data.phone : '',
    isNewUser: Boolean(data.isNewUser),
    name: typeof data.name === 'string' ? data.name : '',
    firstName: typeof data.firstName === 'string' ? data.firstName : '',
    lastName: typeof data.lastName === 'string' ? data.lastName : '',
    gender: typeof data.gender === 'string' ? data.gender : '',
    email: typeof data.email === 'string' ? data.email : '',
    redirect: typeof data.redirect === 'string' ? data.redirect : '',
  };
}

export function getPendingAuth() {
  return pendingAuth;
}

export function clearPendingAuth() {
  pendingAuth = null;
}

export function sanitizeInternalRedirect(raw) {
  if (typeof raw !== 'string') return '/home';
  const trimmed = raw.trim();
  if (
    !trimmed ||
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    /[\r\n\t\0]/.test(trimmed)
  ) {
    return '/home';
  }
  return trimmed;
}
