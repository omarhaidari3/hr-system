import { Link } from 'react-router-dom';

// Privacy policy and terms of use. A plain starting draft: have a UAE lawyer review it
// before charging customers. Kept in English (the legal text), shown left to right.
const env = import.meta.env;
const PROVIDER = env.VITE_PROVIDER_NAME || 'the provider of this HR app';
const CONTACT = env.VITE_CONTACT_EMAIL || '';
const UPDATED = '17 December 2026';

function LegalPage({ title, children }) {
  return (
    <div dir="ltr" lang="en" className="min-h-screen bg-cream-50 px-4 py-10 sm:py-16 font-sans text-ink-800">
      <article className="max-w-2xl mx-auto card p-6 sm:p-10 space-y-5 text-[13.5px] leading-relaxed [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-ink-900 [&_h2]:pt-3 [&_ul]:list-disc [&_ul]:ps-5 [&_ul]:space-y-1">
        <Link to="/login" className="text-xs font-semibold text-brand-600 hover:text-brand-700">← Back to sign in</Link>
        <h1 className="font-display text-3xl font-semibold text-ink-900">{title}</h1>
        <p className="text-xs text-ink-500">Last updated {UPDATED}</p>
        {children}
        <h2>Contact</h2>
        <p>
          Questions about this page: {CONTACT ? <a className="text-brand-700 underline" href={`mailto:${CONTACT}`}>{CONTACT}</a> : 'contact the HR team of your company, who can reach us.'}
        </p>
      </article>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy">
      <p>
        This HR app is provided by {PROVIDER}. Each company that uses it decides what staff information it keeps.
        Under the UAE Personal Data Protection Law (Federal Decree-Law No. 45 of 2021), your employer is the
        <strong> controller</strong> of your data and we are the <strong>processor</strong>: we store and handle it only to run
        the app for your employer.
      </p>

      <h2>What is stored</h2>
      <ul>
        <li>Work details: name, job title, department, employee code, work email, phone, start date and contract.</li>
        <li>Pay details your employer enters: salary, allowances, bank IBAN and routing code, payslips.</li>
        <li>Identity and visa documents your employer records: passport, Emirates ID, visa, labour card and insurance numbers and expiry dates.</li>
        <li>Attendance (clock-in and clock-out times), leave, requests, official letters.</li>
        <li>Chat messages, photos and videos you send in the app, and call and meeting records (who called whom, when, how long). Calls themselves are not recorded.</li>
        <li>Your login email and a securely scrambled password. We never see your password.</li>
      </ul>

      <h2>Why it is used</h2>
      <p>Only to run HR for your company: attendance, leave, payroll, the WPS salary file, letters, chat, calls and reminders. We do not sell data, show ads, or use it for anything else.</p>

      <h2>Who can see it</h2>
      <ul>
        <li>You see your own records.</li>
        <li>Your company's HR team and managers see what their role allows (for example, only HR sees salaries).</li>
        <li>Each company's data is kept apart: no other company can see it.</li>
        <li>Service providers that host the app, under their own security and privacy terms: Supabase (database, files and sign-in), Vercel (the website) and, if your company switches them on, Cloudflare (call relay) and Anthropic (AI features).</li>
      </ul>

      <h2>Where it is kept and for how long</h2>
      <p>
        Data is stored on Supabase's servers, which may be outside the UAE. Your employer decides how long records are kept;
        when a company stops using the app, its data is deleted on request. Encrypted backups are kept for up to 30 days.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask to see, correct or delete your personal data, or object to how it is used. Ask your company's HR team
        first, as they control your records. We will help them answer within the time the law requires.
      </p>

      <h2>Security</h2>
      <p>
        Data is encrypted in transit, access is checked by role on every request, chat files are private, and
        clock-in times come from the server clock. If a breach affects your data, your employer and the authorities
        will be told as the law requires.
      </p>
    </LegalPage>
  );
}

export function TermsPage() {
  return (
    <LegalPage title="Terms of use">
      <p>These terms apply to everyone who uses this HR app, provided by {PROVIDER}. By signing in or creating a company account you agree to them.</p>

      <h2>Company accounts</h2>
      <ul>
        <li>The person who creates a company account confirms they may act for that company and becomes its owner in the app.</li>
        <li>The company is responsible for the staff information it enters, for having a lawful reason to keep it, and for telling its staff how it is used.</li>
        <li>The company decides who gets access and with what role, and removes access when someone leaves.</li>
      </ul>

      <h2>Using the app</h2>
      <ul>
        <li>Keep your password private and use the app only for your work.</li>
        <li>Do not upload unlawful content, try to see other people's or other companies' data, or disrupt the service.</li>
        <li>We may suspend access that breaks these terms.</li>
      </ul>

      <h2>Payroll, WPS and legal calculations</h2>
      <p>
        Leave, gratuity, payroll and WPS figures are calculated from the information the company enters and from UAE rules
        as we understand them. They are a tool, not legal or financial advice. The company must check figures and files
        before paying staff or submitting them to a bank or authority.
      </p>

      <h2>Availability and changes</h2>
      <p>
        We work to keep the app available and the data safe, but the service is provided as it is, without a guarantee
        that it will never be interrupted. We may improve or change features; important changes to these terms will be
        shown in the app.
      </p>

      <h2>Liability</h2>
      <p>To the extent the law allows, we are not liable for indirect losses, or for losses caused by incorrect information entered into the app.</p>

      <h2>Law</h2>
      <p>These terms are governed by the laws of the United Arab Emirates.</p>
    </LegalPage>
  );
}
