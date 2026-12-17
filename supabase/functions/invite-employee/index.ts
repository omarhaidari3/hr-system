// Supabase Edge Function: emails an employee an invitation to set their password.
//
// Deploy (one time, from the project folder):
//   npx supabase login
//   npx supabase link --project-ref <your-project-ref>
//   npx supabase functions deploy invite-employee
//
// Runs on Supabase's servers, so the secret service-role key never reaches the browser.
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
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  // 1. Who is asking? Only HR editors (owner / hr_admin) may invite.
  const authHeader = req.headers.get('Authorization') ?? '';
  const asCaller = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } } });
  const { data: allowed, error: roleError } = await asCaller.rpc('has_role', { roles: ['owner', 'hr_admin'] });
  if (roleError || !allowed) return json({ error: 'Only HR admins and owners can send invitations.' }, 403);
  const { data: callerCompany } = await asCaller.rpc('my_company_id');

  // 2. Validate input.
  let body: { email?: string; redirectTo?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid request body.' }, 400);
  }
  const email = String(body.email ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'A valid email is required.' }, 400);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

  // 3. The email must belong to an employee of the caller's own company.
  const { data: employee } = await admin.from('employees').select('id, user_id, company_id').ilike('email', email).maybeSingle();
  if (!employee || !callerCompany || employee.company_id !== callerCompany) {
    return json({ error: 'No employee record uses this email. Add the employee first.' }, 404);
  }
  if (employee.user_id) return json({ error: 'This employee already has a login. They can use "Forgot password" instead.' }, 409);

  // 4. Send the invitation. (Supabase only allows redirect URLs listed under
  //    Authentication -> URL Configuration -> Redirect URLs.)
  //    The company's name and the inviter's name go into the Wasl invitation email
  //    ({{ .Data.company_name }} and {{ .Data.invited_by }} in supabase/email-templates/invite.html).
  const { data: caller } = await asCaller.auth.getUser(authHeader.replace(/^Bearer\s+/i, ''));
  const [{ data: company }, { data: inviter }] = await Promise.all([
    admin.from('companies').select('name').eq('id', callerCompany).maybeSingle(),
    caller?.user ? admin.from('employees').select('name').eq('user_id', caller.user.id).maybeSingle() : Promise.resolve({ data: null })
  ]);
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: body.redirectTo,
    data: { company_name: company?.name ?? null, invited_by: inviter?.name ?? null }
  });
  if (error) return json({ error: error.message }, 400);

  // 5. Link the new login to the employee record (the database trigger also does this).
  await admin.from('employees').update({ user_id: data.user.id }).eq('id', employee.id).is('user_id', null);

  return json({ ok: true });
});
