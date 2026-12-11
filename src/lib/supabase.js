import { createClient } from '@supabase/supabase-js';

// The project address and the public "anon" key are safe to ship to the browser:
// every visitor's browser receives them anyway, and the database rules (RLS) protect the data.
// Settings in .env or in Vercel override these defaults.
const DEFAULT_URL = 'https://kwweqozaalwibrmrzddx.supabase.co';
const DEFAULT_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3d2Vxb3phYWx3aWJybXJ6ZGR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk2NzA0ODksImV4cCI6MjEwNTI0NjQ4OX0.Kh9rL1EqT354lazV1MuQS8nhkXlf0M0ULdX9KCxxYfM';

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || DEFAULT_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
