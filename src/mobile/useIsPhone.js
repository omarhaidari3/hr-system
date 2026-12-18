import { useSyncExternalStore } from 'react';

// True on phone-sized screens (under 768px), where the phone layout is used.
const PHONE = '(max-width: 767px)';
const watch = (cb) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener('change', cb);
  return () => query.removeEventListener('change', cb);
};
export const useIsPhone = () => useSyncExternalStore(watch, () => window.matchMedia(PHONE).matches, () => false);
