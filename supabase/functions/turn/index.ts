// Supabase Edge Function: short-lived TURN relay passwords for calls and meetings.
//
// Calls connect directly when they can. On strict networks (some office or hotel Wi-Fi)
// they need a relay. This uses Cloudflare's TURN service (first 1,000 GB a month free).
//
// One-time setup:
//   1. Cloudflare dashboard → Realtime → TURN Server → create a TURN key.
//   2. Supabase → Edge Functions → Secrets: add CF_TURN_KEY_ID and CF_TURN_KEY_TOKEN
//      (the key's ID and its API token). Until both are set, calls use direct connections only.
//
// The key stays on the server; only signed-in staff get relay passwords, valid for 24 hours.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const keyId = Deno.env.get('CF_TURN_KEY_ID')?.trim();
  const keyToken = Deno.env.get('CF_TURN_KEY_TOKEN')?.trim();
  if (!keyId || !keyToken) return json({ iceServers: null }); // relay not set up yet

  // Only people who belong to a company get relay passwords.
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    auth: { persistSession: false }
  });
  const { data: employeeId } = await db.rpc('my_employee_id');
  if (!employeeId) return json({ error: 'Please sign in again.' }, 401);

  const res = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${keyId}/credentials/generate-ice-servers`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${keyToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ttl: 86400 })
  });
  if (!res.ok) {
    console.error('TURN credentials failed', res.status);
    return json({ iceServers: null });
  }
  const { iceServers } = await res.json();
  return json({ iceServers: Array.isArray(iceServers) ? iceServers : [iceServers] });
});
