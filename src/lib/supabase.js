// Must run before the client is created: it reads the invite/reset marker from the address.
import '../auth/passwordLink';
import { createClient } from '@supabase/supabase-js';
import { isDemo } from '../demo/demoMode';
import { demoClient } from '../demo/demoClient';

// The project address and the public "anon" key are safe to ship to the browser:
// every visitor's browser receives them anyway, and the database rules (RLS) protect the data.
// Settings in .env or in Vercel override these defaults, but only when they look valid,
// so a typo in the hosting settings can't take the whole site down.
const DEFAULT_URL = 'https://kwweqozaalwibrmrzddx.supabase.co';
const DEFAULT_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3d2Vxb3phYWx3aWJybXJ6ZGR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk2NzA0ODksImV4cCI6MjEwNTI0NjQ4OX0.Kh9rL1EqT354lazV1MuQS8nhkXlf0M0ULdX9KCxxYfM';

// Removes spaces and quotes people often paste by accident.
const clean = (value) => (value || '').trim().replace(/^['"]|['"]$/g, '').trim();

const isValidUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
};

const envUrl = clean(import.meta.env.VITE_SUPABASE_URL).replace(/\/+$/, '');
const envKey = clean(import.meta.env.VITE_SUPABASE_ANON_KEY);

export const supabaseUrl = isValidUrl(envUrl) ? envUrl : DEFAULT_URL;
const supabaseAnonKey = /^(eyJ|sb_publishable_)/.test(envKey) ? envKey : DEFAULT_ANON_KEY;

if (envUrl && supabaseUrl !== envUrl) console.warn('VITE_SUPABASE_URL is not a valid address, using the built-in one.');
if (envKey && supabaseAnonKey !== envKey) console.warn('VITE_SUPABASE_ANON_KEY looks wrong, using the built-in one.');

// Where the login is kept. Normally only while the browser stays open
// (sessionStorage), so on a shared laptop the next person never finds someone
// else signed in. With "Remember me" ticked at sign-in it is kept on the device
// (localStorage) for 30 days, then they sign in again with their password.
const REMEMBER_KEY = 'hr-remember-me';
const REMEMBER_DAYS = 30;
const remembered = () => Number(localStorage.getItem(REMEMBER_KEY)) > Date.now(); // the key holds the end time
export const setRememberMe = (on) =>
  on ? localStorage.setItem(REMEMBER_KEY, String(Date.now() + REMEMBER_DAYS * 86400000)) : localStorage.removeItem(REMEMBER_KEY);

const authStorage = {
  getItem: (key) => (remembered() ? localStorage : sessionStorage).getItem(key),
  setItem: (key, value) => (remembered() ? localStorage : sessionStorage).setItem(key, value),
  removeItem: (key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
};

// Not remembered (any more): saved logins are removed, so after 30 days, or
// from older versions of the app, the person signs in again.
if (typeof window !== 'undefined' && !remembered()) {
  localStorage.removeItem(REMEMBER_KEY);
  Object.keys(localStorage)
    .filter((key) => (key.startsWith('sb-') && key.includes('-auth-token')) || key === 'hr-company-link')
    .forEach((key) => localStorage.removeItem(key));
}

// In the demo (opened from "Try the demo"), a pretend company in the browser answers instead.
export const supabase = isDemo
  ? demoClient
  : createClient(supabaseUrl, supabaseAnonKey, {
      auth: { storage: typeof window !== 'undefined' ? authStorage : undefined, persistSession: true }
    });
