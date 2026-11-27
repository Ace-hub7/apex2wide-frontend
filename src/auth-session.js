import { hydrateSession, refreshSession, logout } from '@netlify/identity';

// Compatibility with @netlify/identity 2.0.1: its persistent SDK session
// outlives its session cookies, while getUser() deletes that session if the
// access cookie is missing. Restore the SDK's cookies before using its APIs.
// This never grants access: the server verifies every token with Identity.
const storageKey = 'gotrue.user';
const recoveryKey = 'a2w.password-recovery';
let preparing;
let ending;

function storedSession() {
  try {
    const session = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (session?.url !== location.origin + '/.netlify/identity' ||
        typeof session.token?.access_token !== 'string' ||
        typeof session.token?.refresh_token !== 'string') return null;
    return session;
  } catch { return null; }
}

function syncCookies(session) {
  if (!session) return;
  for (const [name, token] of [['nf_jwt', session.token.access_token], ['nf_refresh', session.token.refresh_token]]) {
    if (token && token.length <= 12000) document.cookie = `${name}=${encodeURIComponent(token)}; path=/; secure; samesite=lax`;
  }
}

export function sessionError() {
  return Object.assign(new Error('Your authentication session has expired. Sign in again with your current password.'), { status: 401, code: 'SESSION_EXPIRED' });
}

export function prepareSession() {
  if (ending) return ending.then(() => null);
  if (preparing) return preparing;
  preparing = (async () => {
    syncCookies(storedSession());
    const user = await hydrateSession();
    if (!user) return null;
    await refreshSession();
    const session = storedSession();
    if (!session) throw sessionError();
    syncCookies(session);
    return user;
  })().finally(() => { preparing = undefined; });
  return preparing;
}

export function recoveryAccount() {
  try {
    const account = JSON.parse(sessionStorage.getItem(recoveryKey) || 'null');
    return account?.id && account?.email ? account : null;
  } catch { return null; }
}

export function rememberRecovery(user) {
  const account = { id: user.id, email: user.email };
  // Only callback UI state, never passwords or tokens. A refresh must not turn
  // an unfinished password recovery into a normal dashboard session.
  try { sessionStorage.setItem(recoveryKey, JSON.stringify(account)); } catch { /* Current page still holds the account. */ }
  return account;
}

export function clearRecovery() {
  try { sessionStorage.removeItem(recoveryKey); } catch { /* Storage may be unavailable. */ }
}

export function signOut() {
  if (ending) return ending;
  ending = (async () => {
    // Do not let a refresh response recreate a session after logout.
    try { await preparing; } catch { /* Expired sessions can still be cleared. */ }
    await logout();
    clearRecovery();
  })().finally(() => { ending = undefined; });
  return ending;
}

export const authStatus = error => error?.status || error?.cause?.status;

export function authMessage(error, operation = 'login') {
  const status = authStatus(error);
  const detail = [error?.message, error?.cause?.message, error?.cause?.json?.msg, error?.cause?.json?.error_description].filter(Boolean).join(' ');
  if (error?.code === 'AUTH_REQUIRED') return 'Sign in to continue.';
  if (error?.code === 'EMAIL_UNVERIFIED' || /email.*(?:not confirmed|not verified|unverified)|confirm.*email/i.test(detail)) return 'Your email address is not verified. Open your confirmation email before signing in.';
  if (error?.code === 'ACCESS_DENIED') return 'Your account has no dashboard access. Contact the Apex2Wide owner. Your password does not need to be reset.';
  if (error?.code === 'SESSION_EXPIRED' || (operation !== 'login' && status === 401)) return sessionError().message;
  if (status === 429) return 'Too many sign-in requests. Please wait before trying again.';
  if (operation === 'login' && [400, 401].includes(status) && /invalid_grant|invalid.*(?:credentials|password|email)|incorrect.*(?:password|email)|user not found/i.test(detail)) return 'The email or password is incorrect. Please try again.';
  if (operation === 'login' && status === 401) return 'The sign-in service could not establish a valid session. Please try signing in again.';
  if (operation === 'dashboard' && status === 403) return error.message;
  if (operation === 'login' && status === 403) return 'The sign-in service refused this login. Please contact the Apex2Wide owner.';
  if (operation === 'password' && status === 422) return 'The sign-in service could not accept this password. Use a different password with 12–128 characters.';
  return 'The sign-in service is temporarily unavailable. Please try again shortly. Your password does not need to be reset.';
}
