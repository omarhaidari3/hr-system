import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

// Asks the AI service once per page load whether an AI key is set up.
// While it isn't, every AI button stays hidden; they appear by themselves
// as soon as the owner adds ANTHROPIC_API_KEY in Supabase.
let known = false;
let pending = null;

function checkAi() {
  pending ??= supabase.functions
    .invoke('ai', { body: { action: 'status' } })
    .then(({ data }) => (known = data?.enabled === true))
    .catch(() => (known = false));
  return pending;
}

export function useAiEnabled() {
  const [enabled, setEnabled] = useState(known);
  useEffect(() => {
    let live = true;
    checkAi().then((on) => live && setEnabled(on));
    return () => {
      live = false;
    };
  }, []);
  return enabled;
}
