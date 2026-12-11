import { supabase } from '../lib/supabase';

// Emails the employee an invitation link to set their password.
// Runs on the server (supabase/functions/invite-employee) because creating
// logins needs a secret key that must never be in the browser.
export async function sendInvite(email) {
  const { data, error } = await supabase.functions.invoke('invite-employee', {
    body: { email, redirectTo: `${window.location.origin}/set-password` }
  });
  if (error) {
    // The function was never deployed (or the project can't be reached).
    if (error.name === 'FunctionsFetchError' || /failed to send a request/i.test(error.message)) {
      throw new Error(
        'the invite service is not set up on Supabase yet (deploy the "invite-employee" Edge Function, see README step 6)'
      );
    }
    let message = error.message;
    try {
      const body = await error.context.json();
      message = body.error || message;
    } catch {
      // keep the generic message
    }
    throw new Error(message);
  }
  return data;
}
