import { Navigate, Route, Routes } from 'react-router-dom';
import { clearLocalSession, useSession } from './auth/useSession';
import { ForgotPasswordPage, LoginPage, SetPasswordPage } from './auth/AuthPages';
import Workspace from './Workspace';
import { FullScreenMessage } from './components/FullScreenMessage';
import { SERVER_UNREACHABLE } from './lib/errors';
import { supabaseUrl } from './lib/supabase';

// One website for everyone. After sign-in, Workspace decides what each person sees
// based on their role in the employees table.
export default function App() {
  const { session, loading, error } = useSession();

  if (loading) return <FullScreenMessage loading title="Loading..." />;

  if (error && !session) {
    return (
      <FullScreenMessage
        offline
        title="Can't reach the server"
        message={SERVER_UNREACHABLE}
        details={supabaseUrl}
        onRetry={() => window.location.reload()}
        onSignOut={() => {
          clearLocalSession();
          window.location.assign('/login');
        }}
        signOutLabel="Go to sign in"
      />
    );
  }

  return (
    <Routes>
      <Route path="/login" element={session ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/set-password" element={<SetPasswordPage session={session} />} />
      <Route path="/*" element={session ? <Workspace key={session.user.id} session={session} /> : <Navigate to="/login" replace />} />
    </Routes>
  );
}
