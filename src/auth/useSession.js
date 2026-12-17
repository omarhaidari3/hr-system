import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { markMustSetPassword } from './passwordLink';

const CONNECT_TIMEOUT_MS = 10000;

// Tracks the signed-in Supabase session (null when signed out).
// `error` is set when the server can't be reached, so the app can say so
// instead of loading forever.
export function useSession() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      setError('timeout');
      setLoading(false);
    }, CONNECT_TIMEOUT_MS);

    supabase.auth
      .getSession()
      .then(({ data, error: sessionError }) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (sessionError) setError(sessionError.message);
        setSession(data?.session ?? null);
        setLoading(false);
      })
      .catch((err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        setError(err.message || 'network');
        setLoading(false);
      });

    const { data } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (event === 'PASSWORD_RECOVERY') markMustSetPassword();
      setSession(newSession);
    });
    return () => {
      clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, []);

  return { session, loading, error };
}

// Forget the saved login on this device without contacting the server.
// (Supabase's own signOut can wait behind a stuck token refresh, so the
// saved keys are removed directly.)
export const clearLocalSession = () => {
  localStorage.removeItem('hr-remember-me');
  for (const store of [sessionStorage, localStorage]) {
    Object.keys(store)
      .filter((key) => key.startsWith('sb-') && key.includes('-auth-token'))
      .forEach((key) => store.removeItem(key));
  }
};
