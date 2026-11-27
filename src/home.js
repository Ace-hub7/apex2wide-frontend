// Keep invitation and authentication callbacks in private race control.
if (/(invite_token|confirmation_token|recovery_token|access_token)=/.test(location.hash)) {
  location.replace('/admin/' + location.hash);
}
