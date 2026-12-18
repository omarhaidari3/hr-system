import { supabase } from '../lib/supabase';
import { formatMoney } from '../lib/config';
import { notifyEmployee } from './useManagementData';

// Yes or no on a request. Used by the full pages and by the phone home feed.
// Each returns the error, or null when it worked.

// Leave runs in the database, so the balance changes in the same step.
export async function decideLeave(request, decision) {
  const { error } = await supabase.rpc('decide_leave_request', { p_request_id: String(request.id), p_decision: decision });
  return error;
}

// Advances, loans and equipment: the employee is told in their bell.
export async function decideMoneyRequest(req, status) {
  const { error } = await supabase
    .from('general_requests')
    .update({ status, decided_at: new Date().toISOString() })
    .eq('id', req.id)
    .eq('status', 'Pending');
  if (error) return error;
  await notifyEmployee(
    req.employee_id,
    `${req.category} ${status.toLowerCase()}`,
    `Your ${req.category.toLowerCase()} request for ${formatMoney(req.amount)} was ${status.toLowerCase()}.`
  );
  return null;
}
