import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, KeyRound, Lock, Mail, Shield } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { COMPANY } from '../lib/config';
import { clearPasswordLink } from './passwordLink';
import { SERVER_UNREACHABLE, isNetworkError } from '../lib/errors';

const inputClass =
  'w-full pl-10 pr-4 py-3 bg-white border border-cream-300 rounded-xl text-ink-900 placeholder:text-ink-300 outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100';
const buttonClass =
  'w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-b from-brand-500 to-brand-700 hover:from-brand-600 hover:to-brand-800 ring-1 ring-inset ring-white/10 shadow-lg shadow-brand-900/20 active:translate-y-px disabled:opacity-60 transition cursor-pointer';

const friendlyError = (message = '') => {
  if (isNetworkError({ message })) return SERVER_UNREACHABLE;
  if (/invalid login credentials/i.test(message)) return 'Wrong email or password.';
  if (/email not confirmed/i.test(message)) return 'Please confirm your email first using the link we sent you.';
  if (/email rate limit/i.test(message)) {
    return 'The system has sent too many emails in the last hour. Please try again in about an hour, or ask HR to reset your password for you.';
  }
  if (/rate limit|too many/i.test(message)) return 'Too many attempts. Please wait a few minutes and try again.';
  return message || 'Something went wrong. Please try again.';
};

function AuthCard({ icon, title, subtitle, children }) {
  return (
    <div className="min-h-screen w-full grid lg:grid-cols-[1.05fr_1fr] font-sans text-ink-800">
      {/* Brand panel */}
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden p-12 text-cream-50 bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 texture-linen">
        <div aria-hidden className="absolute -right-32 -bottom-32 h-[28rem] w-[28rem] rounded-full border-[40px] border-sand-300/10" />
        <div aria-hidden className="absolute right-24 bottom-24 h-40 w-40 rounded-full border-[14px] border-sage-400/20" />
        <div className="relative flex items-center gap-3">
          <div className="h-11 w-11 rounded-full bg-cream-100 text-brand-700 flex items-center justify-center ring-2 ring-sand-300/60 ring-offset-2 ring-offset-brand-800">
            <Shield className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <span className="font-display text-lg font-semibold block">HR Workspace</span>
            <span className="text-[10px] uppercase tracking-[0.16em] text-sand-300/80">{COMPANY.name}</span>
          </div>
        </div>
        <div className="relative max-w-md space-y-5">
          <span className="block h-1 w-12 rounded-full bg-sand-300" />
          <h2 className="font-display text-4xl xl:text-5xl font-medium leading-[1.1]">
            Your people, <em className="text-sand-200 font-normal">beautifully</em> organised.
          </h2>
          <p className="text-sm text-cream-200/80 leading-relaxed">
            Attendance, leave, documents and requests for the whole team, in one calm place.
          </p>
        </div>
        <div className="relative flex items-center gap-6 text-[11px] text-cream-200/70">
          <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-sage-400" /> Secure sign-in</span>
          <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-sand-300" /> Live updates</span>
          <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-cream-200" /> {COMPANY.country}</span>
        </div>
      </aside>

      {/* Form */}
      <main className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm space-y-7">
          <div className="space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-b from-brand-500 to-brand-700 text-white flex items-center justify-center shadow-lg shadow-brand-900/20 ring-1 ring-inset ring-white/10">
              {icon}
            </div>
            <h1 className="font-display text-3xl font-semibold text-ink-900">{title}</h1>
            <p className="text-sm text-ink-500">{subtitle}</p>
          </div>
          {children}
          <p className="text-[11px] text-ink-400 pt-4 border-t border-cream-300 lg:hidden">{COMPANY.name}</p>
        </div>
      </main>
    </div>
  );
}

function Message({ type, children }) {
  const isError = type === 'error';
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
        isError ? 'bg-brand-50 border-brand-200 text-brand-800' : 'bg-sage-50 border-sage-200 text-sage-800'
      }`}
    >
      {isError ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
      <span>{children}</span>
    </div>
  );
}

function IconInput({ icon: Icon, label, ...props }) {
  return (
    <label className="block">
      <span className="text-ink-600 font-semibold block mb-1.5">{label}</span>
      <span className="relative block">
        <Icon className="w-4 h-4 text-ink-400 absolute left-3.5 top-3.5" />
        <input className={inputClass} {...props} />
      </span>
    </label>
  );
}

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError) {
      setError(friendlyError(signInError.message));
      setBusy(false);
    }
    // On success the app switches to the workspace automatically.
  };

  return (
    <AuthCard icon={<Shield className="w-6 h-6" />} title="Welcome back" subtitle={`Sign in to the ${COMPANY.name} workspace with your work email.`}>
      {error && <Message type="error">{error}</Message>}
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <IconInput
          icon={Mail}
          label="Work email"
          required
          type="email"
          autoComplete="email"
          placeholder="name@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <IconInput
          icon={Lock}
          label="Password"
          required
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-brand-600 hover:text-brand-700 font-semibold">
            Forgot password?
          </Link>
        </div>
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
      <p className="text-center text-[11px] text-ink-400">New employee? Use the invitation link HR emailed you to set your password.</p>
    </AuthCard>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/set-password`
    });
    setBusy(false);
    if (resetError) setError(friendlyError(resetError.message));
    else setSent(true);
  };

  return (
    <AuthCard icon={<KeyRound className="w-6 h-6" />} title="Reset your password" subtitle="We'll email you a link to choose a new password">
      {error && <Message type="error">{error}</Message>}
      {sent ? (
        <Message type="success">If an account exists for {email}, a reset link is on its way. Check your inbox (and spam folder).</Message>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <IconInput
            icon={Mail}
            label="Work email"
            required
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit" disabled={busy} className={buttonClass}>
            {busy ? 'Sending...' : 'Send reset link'}
          </button>
        </form>
      )}
      <p className="text-center text-xs">
        <Link to="/login" className="text-brand-600 hover:text-brand-700 font-semibold">
          ← Back to sign in
        </Link>
      </p>
    </AuthCard>
  );
}

// Reached from an invitation email or a password-reset email.
// Supabase signs the user in from the link, then they choose a password here.
export function SetPasswordPage({ session }) {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // A dead link has been shown once; don't keep redirecting here.
  useEffect(() => {
    if (!session) clearPasswordLink();
  }, [session]);

  if (!session) {
    return (
      <AuthCard icon={<KeyRound className="w-6 h-6" />} title="Link expired" subtitle="This link is invalid or has already been used">
        <Message type="error">Please request a new link. Links only work once and expire after a while.</Message>
        <p className="text-center text-xs">
          <Link to="/forgot-password" className="text-brand-600 hover:text-brand-700 font-semibold">
            Request a new link
          </Link>
        </p>
      </AuthCard>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError('Use at least 8 characters.');
    if (password !== confirm) return setError('The two passwords do not match.');
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) setError(friendlyError(updateError.message));
    else {
      clearPasswordLink();
      navigate('/', { replace: true });
    }
  };

  return (
    <AuthCard
      icon={<KeyRound className="w-6 h-6" />}
      title={`Welcome to ${COMPANY.name}`}
      subtitle={`Choose a password for ${session.user.email}. You will use it with this email every time you sign in.`}
    >
      {error && <Message type="error">{error}</Message>}
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <IconInput
          icon={Lock}
          label="New password"
          required
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <IconInput
          icon={Lock}
          label="Confirm password"
          required
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? 'Saving...' : 'Save password & continue'}
        </button>
      </form>
    </AuthCard>
  );
}
