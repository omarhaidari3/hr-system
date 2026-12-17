import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, Building2, Check, CheckCircle2, Globe2, KeyRound, Lock, Mail, Shield, User } from 'lucide-react';
import { setRememberMe, supabase } from '../lib/supabase';
import { COMPANY } from '../lib/config';
import { clearPasswordLink } from './passwordLink';
import { hasCompanyLink } from './companyLink';
import { COUNTRIES, UAE, currencyFor } from '../lib/countries';
import { SERVER_UNREACHABLE, isNetworkError } from '../lib/errors';
import { t } from '../i18n';
import LanguageSwitch from '../i18n/LanguageSwitch';
import { WaslLogo } from '../components/WaslLogo';
import InstallApp from '../components/InstallApp';

const inputClass =
  'w-full ps-10 pe-4 py-3 bg-white border border-ink-300 rounded-lg text-ink-900 placeholder:text-ink-400 outline-none transition-shadow shadow-xs focus:border-brand-500 focus:ring-4 focus:ring-brand-100';
const buttonClass =
  'w-full py-3 rounded-lg font-semibold text-white bg-brand-600 border border-brand-600 hover:bg-brand-700 shadow-xs disabled:opacity-60 transition-colors cursor-pointer';

const friendlyError = (message = '') => {
  if (isNetworkError({ message })) return SERVER_UNREACHABLE;
  if (/invalid login credentials/i.test(message)) return t("Wrong email or password.");
  if (/email not confirmed/i.test(message)) return t("Please confirm your email first using the link we sent you.");
  if (/email rate limit/i.test(message)) {
    return t("The system has sent too many emails in the last hour. Please try again in about an hour, or ask HR to reset your password for you.");
  }
  if (/rate limit|too many/i.test(message)) return t("Too many attempts. Please wait a few minutes and try again.");
  return message || t("Something went wrong. Please try again.");
};

const FEATURES = [t("Attendance and leave"), t("Payslips and official letters"), t("Salary advances and loans"), t("Team chat, calls and meetings")];

// A company's look shows only when the visit came through that company's own
// sign-in link; otherwise these pages show Wasl itself, so nobody sees
// another company's name.
const branded = () => COMPANY.fromLink === true;
const PRODUCT = 'Wasl';

// The company's initials, e.g. "Gulf Star Trading LLC" -> "GS".
// (Worked out on each render: a company sign-in link changes the name.)
const companyInitials = () =>
  COMPANY.name
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w) && !/^(LLC|LTD|INC|FZE|FZCO|CO)\.?$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('');

function AuthCard({ icon, title, subtitle, children }) {
  return (
    <div className="min-h-screen w-full grid lg:grid-cols-[1fr_1fr] font-sans text-ink-800">
      {/* Letterhead panel */}
      <aside className="relative hidden lg:flex flex-col justify-between p-12 xl:p-16 text-white bg-brand-800 texture-linen brand-panel">
        {branded() ? (
          <div className="flex items-center gap-3">
            {COMPANY.logo_url ? (
              <img src={COMPANY.logo_url} alt="" className="h-12 w-12 rounded-lg bg-white p-1.5 object-contain" />
            ) : (
              <div className="h-12 w-12 rounded-lg bg-white/10 flex items-center justify-center text-base font-semibold">{companyInitials() || 'HR'}</div>
            )}
            <div className="leading-snug">
              <span className="text-lg font-semibold block">{COMPANY.name}</span>
              <span className="text-xs text-white/60">{t("HR on Wasl")}</span>
            </div>
          </div>
        ) : (
          <Link to="/" className="self-start">
            <WaslLogo variant="light" size="lg" sub={t("HR software for growing companies")} />
          </Link>
        )}

        <div className="max-w-md space-y-8">
          <h2 className="font-display text-4xl xl:text-[2.6rem] font-semibold leading-[1.15] tracking-tight">{t("Everything your team needs from HR, in one place.")}</h2>
          <ul className="space-y-3.5 text-sm text-white/80">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-center gap-3">
                <span className="h-6 w-6 shrink-0 rounded-full bg-white/10 flex items-center justify-center">
                  <Check className="w-3.5 h-3.5" />
                </span>
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-white/50 max-w-md">{branded() ? COMPANY.address : t("English and Arabic · Any country, UAE-ready")}</p>
      </aside>

      {/* Form */}
      <main className="relative flex items-center justify-center p-6 sm:p-12">
        <LanguageSwitch className="absolute top-4 end-4" />
        <div className="w-full max-w-sm space-y-7">
          {branded() && COMPANY.logo_url && (
            <div className="lg:hidden flex items-center gap-3">
              <img src={COMPANY.logo_url} alt="" className="h-10 w-10 object-contain" />
              <span className="font-display text-lg text-ink-900">{COMPANY.name}</span>
            </div>
          )}
          <div className="space-y-3">
            <div className="h-11 w-11 rounded-lg border border-ink-200 bg-white text-brand-700 shadow-xs flex items-center justify-center">{icon}</div>
            <h1 className="font-display text-3xl font-semibold text-ink-900"><span className="hand-underline">{title}</span></h1>
            <p className="text-sm text-ink-600 leading-relaxed">{subtitle}</p>
          </div>
          {children}
          <InstallApp />
          <p className="text-[11px] text-ink-400 pt-4 border-t border-ink-200 flex flex-wrap gap-x-3 gap-y-1">
            <span className="lg:hidden">{branded() ? COMPANY.name : PRODUCT}</span>
            {!hasCompanyLink() && <Link to="/" className="hover:text-ink-700 underline">{t("About Wasl")}</Link>}
            <Link to="/privacy" className="hover:text-ink-700 underline">{t("Privacy policy")}</Link>
            <Link to="/terms" className="hover:text-ink-700 underline">{t("Terms of use")}</Link>
          </p>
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
      className={`p-3 rounded-md border-s-4 border text-xs flex items-start gap-2 ${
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
        <Icon className="w-4 h-4 text-ink-400 absolute start-3.5 top-3.5" />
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
  const [remember, setRemember] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setRememberMe(remember); // decides where the login is kept (see lib/supabase.js)
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError) {
      setError(friendlyError(signInError.message));
      setBusy(false);
    }
    // On success the app switches to the workspace automatically.
  };

  return (
    <AuthCard icon={<Shield className="w-5 h-5" />} title={t("Welcome back")} subtitle={t("Use your work email and the password you chose.")}>
      {error && <Message type="error">{error}</Message>}
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <IconInput
          icon={Mail}
          label={t("Work email")}
          required
          type="email"
          autoComplete="email"
          placeholder={t("name@company.com")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <IconInput
          icon={Lock}
          label={t("Password")}
          required
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-ink-700 cursor-pointer select-none">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 accent-brand-600 cursor-pointer" />
            <span>
              {t("Remember me")}
              <span className="block text-[10px] text-ink-400">{t("For 30 days, only on your own device")}</span>
            </span>
          </label>
          <Link to="/forgot-password" className="text-brand-600 hover:text-brand-700 font-semibold">
            {t("Forgot password?")}
          </Link>
        </div>
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? t("Signing in...") : t("Sign in")}
        </button>
      </form>
      <p className="text-center text-[11px] text-ink-400">{t("New employee? Use the invitation link HR emailed you to set your password.")}</p>
      <p className="text-center text-xs border-t border-ink-200 pt-4">
        {t("Setting up HR for your company?")}{' '}
        <Link to="/signup" className="text-brand-600 hover:text-brand-700 font-semibold">
          {t("Create a company account")}
        </Link>
      </p>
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
    <AuthCard icon={<KeyRound className="w-5 h-5" />} title={t("Reset your password")} subtitle={t("We'll email you a link to choose a new password")}>
      {error && <Message type="error">{error}</Message>}
      {sent ? (
        <Message type="success">{t("If an account exists for")}{' '}{email}{t(", a reset link is on its way. Check your inbox (and spam folder).")}</Message>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <IconInput
            icon={Mail}
            label={t("Work email")}
            required
            type="email"
            autoComplete="email"
            placeholder={t("name@company.com")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit" disabled={busy} className={buttonClass}>
            {busy ? t("Sending...") : t("Send reset link")}
          </button>
        </form>
      )}
      <p className="text-center text-xs">
        <Link to="/login" className="text-brand-600 hover:text-brand-700 font-semibold">
          {t("← Back to sign in")}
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
      <AuthCard icon={<KeyRound className="w-5 h-5" />} title={t("Link expired")} subtitle={t("This link is invalid or has already been used")}>
        <Message type="error">{t("Please request a new link. Links only work once and expire after a while.")}</Message>
        <p className="text-center text-xs">
          <Link to="/forgot-password" className="text-brand-600 hover:text-brand-700 font-semibold">
            {t("Request a new link")}
          </Link>
        </p>
      </AuthCard>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError(t("Use at least 8 characters."));
    if (password !== confirm) return setError(t("The two passwords do not match."));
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
      icon={<KeyRound className="w-5 h-5" />}
      title={t("Welcome to {v0}", { v0: branded() ? COMPANY.name : PRODUCT })}
      subtitle={t("Choose a password for {v0}. You will use it with this email every time you sign in.", { v0: session.user.email })}
    >
      {error && <Message type="error">{error}</Message>}
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <IconInput
          icon={Lock}
          label={t("New password")}
          required
          type="password"
          autoComplete="new-password"
          placeholder={t("At least 8 characters")}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <IconInput
          icon={Lock}
          label={t("Confirm password")}
          required
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? t("Saving...") : t("Save password & continue")}
        </button>
      </form>
    </AuthCard>
  );
}

// A new customer creates a login. After confirming the email and signing in,
// they name their company (CreateCompanyPage) and become its owner.
export function SignUpPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 8) return setError(t("Use at least 8 characters."));
    setBusy(true);
    setError('');
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: window.location.origin }
    });
    setBusy(false);
    if (signUpError) {
      if (/signups? not allowed|disabled/i.test(signUpError.message)) return setError(t("New company sign-ups are switched off right now."));
      return setError(friendlyError(signUpError.message));
    }
    // Supabase answers a sign-up for an email that already has an account with a
    // user that has no identities, and sends no email.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return setError(t("This email already has an account. Sign in instead, or use \"Forgot password\" if you don't remember it."));
    }
    // With email confirmation on, there is no session yet: they confirm by email first.
    if (!data.session) setSent(true);
  };

  return (
    <AuthCard icon={<Building2 className="w-5 h-5" />} title={t("Create a company account")} subtitle={t("Use your work email. You will be the owner of your company's HR workspace.")}>
      {error && <Message type="error">{error}</Message>}
      {sent ? (
        <Message type="success">{t("Check your inbox: we sent a confirmation link to {v0}. Open it, then sign in to set up your company.", { v0: email.trim() })}</Message>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <IconInput icon={Mail} label={t("Work email")} required type="email" autoComplete="email" placeholder={t("name@company.com")} value={email} onChange={(e) => setEmail(e.target.value)} />
          <IconInput icon={Lock} label={t("Password")} required type="password" autoComplete="new-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="submit" disabled={busy} className={buttonClass}>
            {busy ? t("Creating...") : t("Create account")}
          </button>
          <p className="text-[11px] text-ink-500 text-center">
            {t("By creating an account you agree to the")}{' '}
            <Link to="/terms" className="underline">{t("Terms of use")}</Link>{' '}{t("and the")}{' '}
            <Link to="/privacy" className="underline">{t("Privacy policy")}</Link>.
          </p>
        </form>
      )}
      <p className="text-center text-xs">
        <Link to="/login" className="text-brand-600 hover:text-brand-700 font-semibold">
          {t("← Back to sign in")}
        </Link>
      </p>
    </AuthCard>
  );
}

// Signed in, but not part of any company yet: either HR still has to add them,
// or they are a new customer starting their own company.
export function CreateCompanyPage({ email, onSignOut }) {
  const [companyName, setCompanyName] = useState('');
  const [yourName, setYourName] = useState('');
  const [country, setCountry] = useState(UAE);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { data: companyId, error: createError } = await supabase.rpc('create_company', { p_company_name: companyName, p_your_name: yourName });
    if (createError) {
      setBusy(false);
      return setError(friendlyError(createError.message));
    }
    // The country sets the currency; both can be changed later under Company & branding.
    if (companyId && country !== UAE) {
      await supabase.from('companies').update({ country, currency: currencyFor(country) }).eq('id', companyId);
    }
    window.location.reload();
  };

  return (
    <AuthCard icon={<Building2 className="w-5 h-5" />} title={t("Set up your company")} subtitle={t("You're signed in as {v0}. Name your company to open its HR workspace.", { v0: email })}>
      {error && <Message type="error">{error}</Message>}
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <IconInput icon={Building2} label={t("Company name")} required maxLength={120} placeholder={t("e.g. Your Company LLC")} value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
        <IconInput icon={User} label={t("Your full name")} required maxLength={120} autoComplete="name" value={yourName} onChange={(e) => setYourName(e.target.value)} />
        <label className="block">
          <span className="text-ink-600 font-semibold block mb-1.5">{t("Country")}</span>
          <span className="relative block">
            <Globe2 className="w-4 h-4 text-ink-400 absolute start-3.5 top-3.5 pointer-events-none" />
            <select className={inputClass} value={country} onChange={(e) => setCountry(e.target.value)}>
              {COUNTRIES.map(([name]) => <option key={name} value={name}>{t(name)}</option>)}
            </select>
          </span>
          <span className="block mt-1 text-[11px] text-ink-500">{t("Salaries are shown in {v0}. You can change this later.", { v0: currencyFor(country) })}</span>
        </label>
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? t("Setting up...") : t("Create my company")}
        </button>
      </form>
      <div className="p-3 rounded-md bg-cream-100 border border-cream-300 text-[11px] text-ink-600 leading-relaxed">
        {t("Joining an existing company instead? Ask its HR team to add you with this email, then sign in again.")}
      </div>
      <p className="text-center text-xs">
        <button type="button" onClick={onSignOut} className="text-brand-600 hover:text-brand-700 font-semibold cursor-pointer">
          {t("Sign out")}
        </button>
      </p>
    </AuthCard>
  );
}
