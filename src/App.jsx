import { Navigate, Route, Routes } from 'react-router-dom';
import { clearLocalSession, useSession } from './auth/useSession';
import { ForgotPasswordPage, LoginPage, SetPasswordPage, SignUpPage } from './auth/AuthPages';
import Workspace from './Workspace';
import { PrivacyPage, TermsPage } from './legal/LegalPages';
import { FullScreenMessage } from './components/FullScreenMessage';
import { SERVER_UNREACHABLE } from './lib/errors';
import { supabaseUrl } from './lib/supabase';
import { mustSetPassword, passwordLinkExpired } from './auth/passwordLink';
import { hasCompanyLink, usePublicBranding } from './auth/companyLink';
import HomePage from './home/HomePage';
import { t } from './i18n';
import { isInstalled } from './lib/install';
import { isDemo } from './demo/demoMode';
import DemoBar from './demo/DemoBar';

// One website for everyone. After sign-in, Workspace decides what each person sees
// based on their role in the employees table.
export default function App() {
  const { session, loading, error } = useSession();
  const brandingReady = usePublicBranding(!loading && !session);

  if (loading || !brandingReady) return <FullScreenMessage loading title={t("Loading...")} />;

  if (error && !session) {
    return (
      <FullScreenMessage
        offline
        title={t("Can't reach the server")}
        message={SERVER_UNREACHABLE}
        details={supabaseUrl}
        onRetry={() => window.location.reload()}
        onSignOut={() => {
          clearLocalSession();
          window.location.assign('/login');
        }}
        signOutLabel={t("Go to sign in")}
      />
    );
  }

  const guard = (element) => <PasswordGate session={session}>{element}</PasswordGate>;

  return (
    <>
      {isDemo && <DemoBar />}
      <Routes>
        <Route path="/demo" element={<Navigate to="/" replace />} />
        <Route path="/c/:slug" element={<Navigate to={session ? '/' : '/login'} replace />} />
        <Route path="/login" element={guard(session ? <Navigate to="/" replace /> : <LoginPage />)} />
        <Route path="/signup" element={session ? <Navigate to="/" replace /> : <SignUpPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/set-password" element={<SetPasswordPage session={session} />} />
        <Route path="/" element={guard(session ? <Workspace key={session.user.id} session={session} /> : hasCompanyLink() || isInstalled() ? <Navigate to="/login" replace /> : <HomePage />)} />
        <Route path="/*" element={guard(session ? <Workspace key={session.user.id} session={session} /> : <Navigate to="/login" replace />)} />
      </Routes>
    </>
  );
}

// Opened from an invite or reset email: choose a password before anything else.
// Checked on every render (not once), so it stops as soon as the password is saved.
function PasswordGate({ session, children }) {
  const toSetPassword = session ? mustSetPassword() : passwordLinkExpired();
  return toSetPassword ? <Navigate to="/set-password" replace /> : children;
}
