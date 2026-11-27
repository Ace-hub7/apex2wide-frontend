// Native invitation/reset emails may land at the site's root. Move only their
// fragment to the local admin callback; never send it to a server or analytics.
const callback = new URLSearchParams(location.hash.slice(1));
const emailCallback = ['invite_token', 'recovery_token', 'confirmation_token', 'email_change_token', 'error', 'error_code'].some(key => callback.has(key)) ||
  (callback.has('access_token') && ['recovery', 'invite', 'signup', 'email_change'].includes(callback.get('type')));
if (location.pathname !== '/admin/' && location.pathname !== '/admin' && emailCallback) {
  location.replace('/admin/' + location.hash);
}
