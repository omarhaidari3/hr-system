// Invitation and password-reset emails open the site with a marker in the address,
// for example  #access_token=...&type=recovery.  Supabase signs the person in and then
// wipes the address, so the marker is read here first, before the Supabase client starts.
// Wherever the link lands (even the home page), the app then sends the person
// to the "choose a new password" page until they save one.

const FLAG = 'hr-must-set-password';
const EXPIRED = 'hr-password-link-expired';

const readLink = () => {
  if (typeof window === 'undefined') return;
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const query = new URLSearchParams(window.location.search);
  const type = hash.get('type') || query.get('type');
  const errorCode = hash.get('error_code') || query.get('error_code') || hash.get('error') || query.get('error');

  if (type === 'recovery' || type === 'invite') sessionStorage.setItem(FLAG, '1');
  if (errorCode) sessionStorage.setItem(EXPIRED, '1');
};

readLink();

export const mustSetPassword = () => sessionStorage.getItem(FLAG) === '1';
export const markMustSetPassword = () => sessionStorage.setItem(FLAG, '1');
export const passwordLinkExpired = () => sessionStorage.getItem(EXPIRED) === '1';

export const clearPasswordLink = () => {
  sessionStorage.removeItem(FLAG);
  sessionStorage.removeItem(EXPIRED);
};
