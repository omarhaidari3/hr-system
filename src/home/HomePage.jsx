import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CalendarDays, Check, HandCoins, Languages, MessageSquare, Minus, MousePointerClick, Plus, Wallet } from 'lucide-react';
import LanguageSwitch from '../i18n/LanguageSwitch';
import { t } from '../i18n';
import { AttendanceArt, HeroArt, PayslipCard, PhoneArt, RemindersArt } from './HomeArt';
import { WaslLogo, WaslMark } from '../components/WaslLogo';
import InstallApp from '../components/InstallApp';
import { onScrolled, useReveal, useScrollProgress, useSpotlight, useTilt } from '../lib/motion';

// The public homepage: what Wasl is, for people who are not signed in.
const PRODUCT = 'Wasl';

const primary =
  'inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg font-semibold text-white bg-brand-600 border border-brand-600 hover:bg-brand-700 shadow-xs transition-all duration-200 hover:-translate-y-px group';
const secondary =
  'inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg font-semibold text-ink-800 bg-white border border-ink-300 hover:bg-ink-50 hover:border-ink-400 shadow-xs transition-all duration-200 hover:-translate-y-px group';

function Logo() {
  return (
    <Link to="/" className="whitespace-nowrap" aria-label={PRODUCT}>
      <WaslLogo />
    </Link>
  );
}

function Eyebrow({ children }) {
  return <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">{children}</p>;
}

function Feature({ title, text, points, art, flip }) {
  return (
    <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
      <div data-reveal className={`space-y-5 ${flip ? 'lg:order-2' : ''}`}>
        <h3 className="heading-display text-3xl sm:text-[2.1rem] leading-tight text-ink-900">{title}</h3>
        <p className="text-ink-600 leading-relaxed">{text}</p>
        <ul className="space-y-2.5 text-sm text-ink-700">
          {points.map((point) => (
            <li key={point} className="flex gap-3">
              <Check className="w-4 h-4 mt-0.5 text-sage-600 shrink-0" />
              {point}
            </li>
          ))}
        </ul>
      </div>
      <div data-reveal style={{ '--d': '120ms' }} className={`spotlight rounded-2xl bg-sand-50 border border-sand-200 p-6 sm:p-10 flex justify-center ${flip ? 'lg:order-1' : ''}`}>{art}</div>
    </div>
  );
}

function Question({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-ink-200">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="w-full py-5 flex items-center justify-between gap-4 text-start font-semibold text-ink-900 hover:text-brand-700 transition-colors cursor-pointer">
        {q}
        {open ? <Minus className="w-4 h-4 shrink-0 text-ink-500" /> : <Plus className="w-4 h-4 shrink-0 text-ink-500" />}
      </button>
      {open && <p className="page-in pb-5 -mt-1 text-sm text-ink-600 leading-relaxed max-w-2xl">{a}</p>}
    </div>
  );
}

export default function HomePage() {
  useReveal();
  useSpotlight();
  const heroRef = useTilt(4);
  const stepsRef = useScrollProgress();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => onScrolled(setScrolled), []);
  const more = [
    [Wallet, t("Payroll and WPS"), t("Salaries, allowances and deductions in one table, and the WPS salary file for your bank.")],
    [HandCoins, t("Advances and loans"), t("Staff ask from their phone; you approve, and a signed receipt is ready to print.")],
    [CalendarDays, t("Company calendar"), t("Public holidays, leave, meetings, birthdays and expiry dates in one calendar.")],
    [MessageSquare, t("Chat, calls and meetings"), t("Talk to your team privately, call them, or start a video meeting, without another app.")],
    [Languages, t("English and Arabic"), t("Every screen works in both languages, right to left included. Each person picks their own.")],
    [Building2, t("Your company's look"), t("Your logo, colours and sign-in link, so staff see your company, not ours.")]
  ];

  return (
    <div className="min-h-screen bg-cream-50 text-ink-800 font-sans">
      {/* Top bar */}
      <header className={`sticky top-0 z-20 bg-cream-50/85 backdrop-blur-md border-b transition-[border-color,box-shadow] duration-300 ${scrolled ? 'border-ink-200 shadow-[0_1px_14px_-8px_rgba(36,31,27,0.25)]' : 'border-transparent'}`}>
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Logo />
          <nav className="hidden md:flex items-center gap-7 text-sm text-ink-600">
            <a href="#features" className="hover:text-ink-900 transition-colors">{t("Features")}</a>
            <a href="#uae" className="hover:text-ink-900 transition-colors">{t("Made for the UAE")}</a>
            <a href="#faq" className="hover:text-ink-900 transition-colors">{t("FAQ")}</a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden sm:block"><LanguageSwitch /></span>
            <Link to="/login" className="px-2 sm:px-3 py-2 text-sm font-semibold text-ink-700 hover:text-ink-900 whitespace-nowrap">{t("Sign in")}</Link>
            <Link to="/signup" className={`${primary} !px-3 sm:!px-4 !py-2 text-sm whitespace-nowrap`}>{t("Start free")}</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section ref={heroRef} className="relative overflow-hidden">
        <div className="absolute inset-0 home-paper-lines pointer-events-none" aria-hidden="true" />
        <div className="absolute inset-0 hero-glow pointer-events-none" aria-hidden="true" />
        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-16 sm:pt-24 pb-24 sm:pb-32 grid lg:grid-cols-[1fr_1.1fr] gap-14 lg:gap-12 items-center">
          <div className="space-y-7">
            <div data-reveal><Eyebrow>{t("HR software for growing companies")}</Eyebrow></div>
            <h1 data-reveal style={{ '--d': '80ms' }} className="heading-display text-[2.6rem] sm:text-6xl leading-[1.05] text-ink-900 tracking-tight">
              {t("Attendance, leave and payroll in one place.")}
            </h1>
            <p data-reveal style={{ '--d': '160ms' }} className="text-lg text-ink-600 leading-relaxed max-w-xl">
              {t("In English and Arabic. Payslips and letters go out with your logo, signature and stamp.")}
            </p>
            <div data-reveal style={{ '--d': '240ms' }} className="flex flex-wrap gap-3">
              {/* A full page load: the demo swaps in its own pretend data when the page starts. */}
              <a href="/demo" className={primary}>
                <MousePointerClick className="w-4 h-4" /> {t("Try the demo")}
              </a>
              <Link to="/signup" className={secondary}>
                {t("Create your company account")} <ArrowRight className="w-4 h-4 rtl:rotate-180 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
              </Link>
            </div>
            <p data-reveal style={{ '--d': '320ms' }} className="text-xs text-ink-500 flex flex-wrap gap-x-5 gap-y-1">
              <span className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-sage-600" />{t("No card needed")}</span>
              <span className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-sage-600" />{t("Works on any phone")}</span>
            </p>
          </div>
          <div data-reveal style={{ '--d': '200ms' }}>
            <div data-tilt>
              <HeroArt />
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-6xl mx-auto px-5 sm:px-8 py-24 space-y-28">
        <h2 data-reveal className="heading-display text-4xl sm:text-5xl leading-tight text-ink-900">{t("What Wasl does")}</h2>

        <Feature
          title={t("Payslips and letters on your letterhead")}
          text={t("Upload your signature and stamp once. Every payslip, salary certificate, NOC and receipt then carries them.")}
          points={[
            t("Salary certificates, salary transfer letters, NOCs, employment and experience letters"),
            t("Three paper styles: Classic, Modern and Minimal"),
            t("Print or save as PDF in one click")
          ]}
          art={<div className="w-full max-w-[300px] -rotate-1"><PayslipCard /></div>}
        />

        <Feature
          flip
          title={t("See who is at work")}
          text={t("Staff clock in and out from their phone. Leave requests arrive with the remaining balance shown.")}
          points={[t("Live list of who is on shift"), t("UAE leave types, including Hajj leave"), t("Approve or decline in one click; the employee is notified")]}
          art={<div className="w-full max-w-sm"><AttendanceArt /></div>}
        />

        <Feature
          title={t("An app for every employee")}
          text={t("Employees clock in, ask for leave or an advance, download payslips and request letters from their phone.")}
          points={[t("Invites by email; staff choose their own password"), t("Each person sees only what their role allows"), t("Notifications when something is approved")]}
          art={<PhoneArt />}
        />
      </section>

      {/* More features */}
      <section className="bg-cream-100 border-y border-ink-100">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-20 space-y-12">
          <h2 data-reveal className="heading-display text-3xl sm:text-4xl text-ink-900 max-w-xl">{t("Also included")}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-ink-200 border border-ink-200 rounded-xl overflow-hidden">
            {more.map(([Icon, title, text], i) => (
              <div key={title} data-reveal style={{ '--d': `${(i % 3) * 90}ms` }} className="spotlight group bg-white p-7 space-y-3">
                <Icon className="w-5 h-5 text-brand-700 transition-transform duration-300 group-hover:-translate-y-0.5" />
                <h3 className="font-semibold text-ink-900">{title}</h3>
                <p className="text-sm text-ink-600 leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* UAE */}
      <section id="uae" className="max-w-6xl mx-auto px-5 sm:px-8 py-24 grid lg:grid-cols-2 gap-14 items-center">
        <div data-reveal className="space-y-6">
          <h2 className="heading-display text-4xl leading-tight text-ink-900">{t("Made for the UAE")}</h2>
          <p className="text-ink-600 leading-relaxed">{t("Wasl works in any country, in your own currency. For UAE companies, the local details are already in.")}</p>
          <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-3 text-sm text-ink-700">
            {[
              t("Salaries in AED, or any currency"),
              t("WPS salary file for your bank"),
              t("Trade licence and TRN on letters"),
              t("Visa, Emirates ID and labour card reminders"),
              t("Passport and health insurance expiry"),
              t("UAE leave types; holidays skipped in leave and payroll")
            ].map((item) => (
              <li key={item} className="flex gap-2.5">
                <Check className="w-4 h-4 mt-0.5 text-sage-600 shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div data-reveal style={{ '--d': '120ms' }} className="space-y-5">
          <RemindersArt />
          <div className="rounded-xl border border-ink-200 bg-white p-6 text-center">
            <p className="font-arabic-display text-3xl text-ink-900" dir="rtl" lang="ar">مرحبًا بفريقك</p>
            <p className="text-xs text-ink-500 mt-2">{t("Every screen in Arabic too, right to left.")}</p>
          </div>
        </div>
      </section>

      {/* How to start */}
      <section className="bg-brand-800 brand-panel text-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-20 space-y-12">
          <h2 data-reveal className="heading-display text-3xl sm:text-4xl max-w-xl">{t("How to start")}</h2>
          {/* Wasl means "connection": a line draws through the steps as you scroll and lights each one. */}
          <div ref={stepsRef} className="relative">
          <div className="hidden md:block absolute top-0 inset-x-0 h-px bg-white/15" aria-hidden="true" />
          <div className="connect-line hidden md:block absolute top-0 inset-x-0 h-px bg-white/80" aria-hidden="true" />
          <ol className="grid md:grid-cols-3 gap-8">
            {[
              [t("Create your company"), t("Sign up with your work email and your company name. You become the owner.")],
              [t("Make it yours"), t("Add your logo, colour, signature and stamp. Pick your own sign-in link.")],
              [t("Invite your team"), t("Add each person once. They get an email, choose a password and they are in.")]
            ].map(([title, text], i) => (
              <li key={title} data-reveal style={{ '--d': `${i * 120}ms` }} className="relative space-y-3 pt-5 md:pt-7 max-md:border-t max-md:border-white/20">
                <span className="hidden md:block absolute -top-[5px] start-0 h-[11px] w-[11px] rounded-full border border-white/60 bg-brand-800" aria-hidden="true">
                  <span className="connect-dot-fill absolute -inset-px rounded-full bg-white shadow-[0_0_0_5px_rgba(255,255,255,0.15)]" style={{ '--i': i }} />
                </span>
                <span className="heading-display text-4xl text-white/40">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="font-semibold text-lg">{title}</h3>
                <p className="text-sm text-white/70 leading-relaxed">{text}</p>
              </li>
            ))}
          </ol>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-3xl mx-auto px-5 sm:px-8 py-24">
        <h2 data-reveal className="heading-display text-4xl text-ink-900 mb-8">{t("Frequently asked questions")}</h2>
        <div data-reveal>
        <Question q={t("Who can see our company's data?")} a={t("Only people in your company. Each company's data is kept apart, and each person sees only what their role allows: employees see their own things, HR and owners see the team.")} />
        <Question q={t("Do my staff need to install anything?")} a={t("No. It opens in any browser, on a phone or a computer. Give them your company's sign-in link and they are ready.")} />
        <Question q={t("Can we use it in Arabic?")} a={t("Yes. Every screen works in English and Arabic, and each person switches with one button.")} />
        <Question q={t("Will the papers have our logo and signature?")} a={t("Yes. Payslips, letters and receipts use your logo, your letterhead style, and the signature and stamp you upload.")} />
        <Question q={t("Can I try it before deciding?")} a={t("Yes. Open the demo to see a sample company, or create your company account and try it with your team. No card needed.")} />
        </div>
      </section>

      {/* Final call */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pb-24">
        <div data-reveal className="spotlight rounded-2xl border border-sand-200 bg-sand-50 px-6 sm:px-14 py-14 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <h2 className="heading-display text-3xl sm:text-4xl text-ink-900">{t("See it for yourself")}</h2>
            <p className="text-ink-600">{t("Open the demo, or set up your company in a few minutes.")}</p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a href="/demo" className={secondary}>{t("Try the demo")}</a>
            <Link to="/signup" className={primary}>
              {t("Start free")} <ArrowRight className="w-4 h-4 rtl:rotate-180 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-ink-100">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-500">
          <div className="flex items-center gap-3">
            <WaslMark className="w-4 h-4" />
            <span>© {new Date().getFullYear()} {PRODUCT}</span>
          </div>
          <div className="flex items-center gap-5">
            <span className="sm:hidden"><LanguageSwitch /></span>
            <InstallApp variant="link" />
            <Link to="/privacy" className="hover:text-ink-800">{t("Privacy policy")}</Link>
            <Link to="/terms" className="hover:text-ink-800">{t("Terms of use")}</Link>
            <Link to="/login" className="hover:text-ink-800">{t("Sign in")}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
