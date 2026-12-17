// The "Try the demo" mode: a sample company that lives only in this browser tab.
// Opening /demo turns it on for the tab; leaving it reloads the page so the real
// Supabase connection comes back. Nothing done in the demo reaches the database.
const KEY = 'wasl-demo';

if (typeof window !== 'undefined' && window.location.pathname === '/demo') sessionStorage.setItem(KEY, '1');

export const isDemo = typeof window !== 'undefined' && sessionStorage.getItem(KEY) === '1';

export function leaveDemo(to = '/') {
  sessionStorage.removeItem(KEY);
  window.location.assign(to);
}
