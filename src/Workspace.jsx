import { useCallback, useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import { applyCompany, isManagementRole } from './lib/config';
import { applyBrand } from './lib/brand';
import { CreateCompanyPage } from './auth/AuthPages';
import { clearLocalSession } from './auth/useSession';
import { FullScreenMessage } from './components/FullScreenMessage';
import { SERVER_UNREACHABLE, isNetworkError } from './lib/errors';
import ManagementWorkspace from './management/ManagementWorkspace';
import EmployeeWorkspace from './employee/EmployeeWorkspace';
import CallProvider from './calls/CallProvider';
import { t } from './i18n';
import { isDemo, leaveDemo } from './demo/demoMode';

// Find the employee record for the signed-in user.
async function loadProfile(user) {
  const byUser = await supabase.from('employees').select('*').eq('user_id', user.id).maybeSingle();
  if (byUser.error) throw byUser.error;
  if (byUser.data) return byUser.data;

  // First sign-in: link the login to the employee record with the same email.
  // (Database function from supabase/migrations; safe to call every time.)
  const claimed = await supabase.rpc('claim_employee_profile');
  if (!claimed.error) {
    const row = Array.isArray(claimed.data) ? claimed.data[0] : claimed.data;
    if (row) return row;
    return null;
  }

  // The database migration hasn't been run yet: fall back to matching by email.
  const byEmail = await supabase.from('employees').select('*').eq('email', user.email.toLowerCase()).maybeSingle();
  if (byEmail.error) throw byEmail.error;
  return byEmail.data;
}

// The person's company: its name, details, logo and colour.
// The name is also kept on the login, so Wasl's emails (password reset and others)
// can show which company the account belongs to.
async function loadCompany(user) {
  const { data, error } = await supabase.from('companies').select('*').maybeSingle();
  if (error) throw error;
  applyCompany(data);
  applyBrand(data?.brand_color);
  if (data?.name && user?.user_metadata?.company_name !== data.name) {
    Promise.resolve().then(() => supabase.auth.updateUser({ data: { company_name: data.name } })).catch(() => {});
  }
}

export default function Workspace({ session }) {
  const [state, setState] = useState({ status: 'loading', profile: null, error: '' });
  // Management users can switch to their own employee view (to clock in, request leave...)
  const [employeeView, setEmployeeView] = useState(false);

  const user = session.user;

  useEffect(() => {
    let active = true;
    loadProfile(user)
      .then(async (profile) => {
        if (profile) await loadCompany(user);
        if (active) setState({ status: profile ? 'ready' : 'unlinked', profile, error: '' });
      })
      .catch((err) => active && setState({ status: 'error', profile: null, error: err.message }));
    return () => {
      active = false;
    };
  }, [user]);

  // Keep the profile fresh (e.g. leave balance changes after HR approves leave).
  const profileId = state.profile?.id;
  const refreshProfile = useCallback(async () => {
    if (!profileId) return;
    const { data } = await supabase.from('employees').select('*').eq('id', profileId).maybeSingle();
    if (data) setState((s) => ({ ...s, profile: data }));
  }, [profileId]);

  useEffect(() => {
    if (!profileId) return;
    const channel = supabase
      .channel(`my-profile-${profileId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'employees', filter: `id=eq.${profileId}` }, refreshProfile)
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [profileId, refreshProfile]);

  // A full page load afterwards, so nothing of this person (company name, logo,
  // colour) stays on screen for the next one.
  const signOut = async () => {
    if (isDemo) return leaveDemo('/');
    await supabase.auth.signOut().catch(() => {});
    clearLocalSession();
    window.location.assign('/login');
  };

  if (state.status === 'loading') return <FullScreenMessage loading title={t("Opening your workspace...")} />;

  if (state.status === 'error') {
    const offline = isNetworkError(state.error);
    return (
      <FullScreenMessage
        offline={offline}
        title={offline ? t("Can't reach the server") : t("Couldn't load your profile")}
        message={offline ? SERVER_UNREACHABLE : state.error}
        onRetry={() => window.location.reload()}
        onSignOut={signOut}
      />
    );
  }

  if (state.status === 'unlinked') {
    return <CreateCompanyPage email={user.email} onSignOut={signOut} />;
  }

  const profile = state.profile;

  if (profile.is_activated === false) {
    return (
      <FullScreenMessage
        title={t("Account deactivated")}
        message={t("Your access has been turned off. Please contact HR if you think this is a mistake.")}
        onSignOut={signOut}
      />
    );
  }

  const role = profile.system_role || 'employee';

  // Calls ring on every page, so the call system wraps both views.
  return (
    <CallProvider key={profile.id} profile={profile}>
      {isManagementRole(role) && !employeeView ? (
        <ManagementWorkspace profile={profile} role={role} onSignOut={signOut} onSwitchToEmployeeView={() => setEmployeeView(true)} />
      ) : (
        <EmployeeWorkspace
          profile={profile}
          onSignOut={signOut}
          onSwitchToManagement={isManagementRole(role) ? () => setEmployeeView(false) : null}
        />
      )}
    </CallProvider>
  );
}
