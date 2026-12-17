// "Install the app": lets people add Wasl to their phone's home screen, free,
// without the App Store or Google Play.
// - Android / Chrome / Edge: the browser offers an install prompt; we keep it
//   and show it when the person taps our button.
// - iPhone / iPad (Safari): there is no prompt; we show the two steps instead.
let deferredPrompt = null;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
}

// Already opened from the home screen?
export const isInstalled = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

// iPhone or iPad (iPadOS also reports itself as a Mac with touch).
export const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// 'prompt': the browser can install it · 'ios': show the steps · null: nothing to offer
export const installMode = () => {
  if (isInstalled()) return null;
  if (deferredPrompt) return 'prompt';
  if (isIOS()) return 'ios';
  return null;
};

export const onInstallChange = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const promptInstall = async () => {
  if (!deferredPrompt) return false;
  const e = deferredPrompt;
  deferredPrompt = null;
  e.prompt();
  const choice = await e.userChoice.catch(() => null);
  notify();
  return choice?.outcome === 'accepted';
};
