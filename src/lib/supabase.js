// Must run before the client is created: it reads the invite/reset marker from the address.
import '../auth/passwordLink';
import { createClient } from '@supabase/supabase-js';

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

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
