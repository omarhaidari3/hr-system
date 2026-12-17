import { Check, Clock, FileText, Users } from 'lucide-react';
import { t } from '../i18n';

// Pictures of the app for the homepage, drawn with HTML so they follow the
// brand colour and the language. The names and numbers are examples.

const PEOPLE = [
  { name: 'Fatima Al Zaabi', role: 'HR Manager', initials: 'FZ', tone: 'bg-brand-100 text-brand-800' },
  { name: 'Rahul Menon', role: 'Accountant', initials: 'RM', tone: 'bg-ink-100 text-ink-700' },
  { name: 'Omar Haddad', role: 'Site Engineer', initials: 'OH', tone: 'bg-brand-50 text-brand-700' },
  { name: 'Aisha Khan', role: 'Designer', initials: 'AK', tone: 'bg-ink-200 text-ink-800' },
  { name: 'Daniel Costa', role: 'Sales Lead', initials: 'DC', tone: 'bg-brand-200 text-brand-900' }
];

export function Initials({ person, className = 'h-7 w-7 text-[10px]' }) {
  return <span className={`${className} ${person.tone} rounded-full font-semibold flex items-center justify-center shrink-0 ring-2 ring-white`}>{person.initials}</span>;
}

// A hand-written signature.
// With animate, it writes itself again and again, as if being signed now.
export function Signature({ className = 'h-10 w-28 text-ink-800', animate = false }) {
  return (
    <svg viewBox="0 0 120 44" className={className} fill="none" aria-hidden="true">
      <path
        pathLength="1"
        className={animate ? 'anim-sign' : undefined}
        d="M4 33c7-1 13-12 19-21 3-4 6-5 5 1-1 7-7 16-3 18 4 2 9-12 13-12 3 0-1 10 2 10 4 0 7-9 11-9 3 0 0 7 4 7 6 0 12-7 22-9 7-1 15 0 21-1M30 38c18-3 40-4 66-6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// A round company stamp.
// With animate, it presses down just after the signature is written.
export function Stamp({ className = 'h-20 w-20 text-brand-700', animate = false }) {
  return (
    <svg viewBox="0 0 100 100" className={`${className} ${animate ? 'anim-stamp' : ''}`} aria-hidden="true">
      <defs>
        <path id="stamp-ring" d="M50 50 m-34 0 a34 34 0 1 1 68 0 a34 34 0 1 1 -68 0" />
      </defs>
      <g fill="none" stroke="currentColor" opacity="0.85">
        <circle cx="50" cy="50" r="46" strokeWidth="2.5" />
        <circle cx="50" cy="50" r="41" strokeWidth="1" />
        <circle cx="50" cy="50" r="25" strokeWidth="1" />
      </g>
      <text fill="currentColor" fontSize="8.5" fontWeight="700" letterSpacing="2.2" opacity="0.85">
        <textPath href="#stamp-ring">AL NOOR TRADING LLC · DUBAI · U.A.E ·</textPath>
      </text>
      <text x="50" y="47" textAnchor="middle" fill="currentColor" fontSize="7" fontWeight="700" opacity="0.85">
        HR
      </text>
      <text x="50" y="57" textAnchor="middle" fill="currentColor" fontSize="6" fontWeight="600" opacity="0.85">
        DEPT.
      </text>
    </svg>
  );
}

// The main picture: the app window with a payslip laid on top of it.
export function HeroArt() {
  return (
    <div className="relative">
      <AppWindow />
      {/* The payslip, small, in the corner */}
      <div className="absolute -bottom-10 -end-3 sm:-end-8 w-[270px] origin-bottom-right rtl:origin-bottom-left scale-[0.5] sm:scale-[0.6] rotate-3">
        <PayslipCard />
      </div>
    </div>
  );
}

function AppWindow() {
  const nav = [t("Dashboard"), t("Team directory"), t("Attendance today"), t("Leave requests"), t("Payroll")];
  return (
    <div dir="ltr" className="rounded-xl border border-ink-200 bg-white shadow-[0_30px_60px_-20px_rgba(16,24,40,0.25)] overflow-hidden text-[10px] select-none">
      <div className="h-7 border-b border-ink-100 bg-cream-100 flex items-center gap-1.5 px-3">
        <span className="h-2 w-2 rounded-full bg-ink-200" />
        <span className="h-2 w-2 rounded-full bg-ink-200" />
        <span className="h-2 w-2 rounded-full bg-ink-200" />
        <span className="ms-3 h-4 flex-1 max-w-[220px] rounded bg-white border border-ink-100 text-[9px] text-ink-400 px-2 flex items-center">alnoor.hrworkspace.app</span>
      </div>
      <div className="flex">
        <div className="hidden sm:flex w-36 shrink-0 flex-col gap-1 bg-brand-800 brand-panel text-white/70 p-3">
          <div className="flex items-center gap-2 pb-3 mb-1 border-b border-white/10">
            <span className="h-6 w-6 rounded-md bg-white text-brand-800 font-bold flex items-center justify-center text-[9px]">AN</span>
            <span className="font-semibold text-white leading-tight">Al Noor Trading</span>
          </div>
          {nav.map((item, i) => (
            <span key={item} className={`px-2 py-1.5 rounded-md ${i === 0 ? 'bg-white text-ink-900 font-semibold' : ''}`}>
              {item}
            </span>
          ))}
        </div>
        <div className="flex-1 p-4 space-y-3 bg-cream-50 min-w-0">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-ink-400 text-[9px]">{t("Thursday, 17 December")}</p>
              <p className="text-[13px] font-semibold text-ink-900">{t("Good morning, Fatima")}</p>
            </div>
            <span className="px-2 py-1 rounded-md bg-brand-600 text-white font-semibold">{t("Add member")}</span>
          </div>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-2">
            {[
              [t("Headcount"), '48', t("+3 this month")],
              [t("On shift now"), '41', t("85% of the team")],
              [t("Leave requests"), '5', t("Waiting for a decision")],
              [t("Monthly payroll"), '612,400', 'AED']
            ].map(([label, value, note]) => (
              <div key={label} className="rounded-lg border border-ink-200 bg-white p-2.5 min-w-0">
                <p className="text-ink-500 truncate">{label}</p>
                <p className="text-[15px] font-semibold text-ink-900 mt-0.5 tabular-nums">{value}</p>
                <p className="text-[8.5px] text-ink-400 truncate">{note}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-5 gap-2">
            <div className="col-span-3 rounded-lg border border-ink-200 bg-white p-3">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-ink-800">{t("Attendance this week")}</p>
                <p className="text-sage-700 font-semibold">94%</p>
              </div>
              <div className="mt-3 h-20 flex items-end gap-2">
                {[
                  [t("Mon"), 92],
                  [t("Tue"), 96],
                  [t("Wed"), 88],
                  [t("Thu"), 97],
                  [t("Fri"), 90],
                  [t("Sat"), 54],
                  [t("Sun"), 0]
                ].map(([day, pct], i) => (
                  <div key={day} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <div className={`w-full rounded-sm anim-bar ${i === 3 ? 'bg-brand-600' : pct ? 'bg-brand-200' : 'bg-ink-100'}`} style={{ height: `${Math.max(pct, 4)}%`, animationDelay: `${i * 0.35}s` }} />
                    <span className="text-[8px] text-ink-400">{day}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="col-span-2 rounded-lg border border-ink-200 bg-white p-3 space-y-2">
              <p className="font-semibold text-ink-800">{t("Team by department")}</p>
              {[
                [t("Operations"), 18],
                [t("Sales"), 12],
                [t("Finance"), 8],
                [t("Engineering"), 10]
              ].map(([dept, n]) => (
                <div key={dept}>
                  <div className="flex justify-between text-[8.5px] text-ink-500">
                    <span>{dept}</span>
                    <span className="tabular-nums">{n}</span>
                  </div>
                  <div className="h-1 rounded-full bg-ink-100">
                    <div className="h-full rounded-full bg-brand-600 anim-grow-x" style={{ width: `${(n / 18) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-ink-200 bg-white">
            <p className="px-3 py-2 border-b border-ink-100 font-semibold text-ink-800">{t("Waiting for you")}</p>
            {[
              [PEOPLE[2], t("Annual Leave"), t("3 days")],
              [PEOPLE[1], t("Salary Advance"), '2,500 AED']
            ].map(([person, what, note]) => (
              <div key={person.name} className="flex items-center gap-2 px-3 py-2 border-b border-ink-100 last:border-0">
                <Initials person={person} className="h-6 w-6 text-[8px]" />
                <span className="font-semibold text-ink-800 truncate">{person.name}</span>
                <span className="text-ink-500 truncate hidden md:inline">{what}</span>
                <span className="ms-auto text-ink-400 whitespace-nowrap">{note}</span>
                <span className="px-1.5 py-0.5 rounded bg-brand-600 text-white font-semibold">{t("Review")}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// A payslip on company paper, signed and stamped.
export function PayslipCard() {
  const rows = [
    [t("Basic salary"), '9,000.00'],
    [t("Housing allowance"), '3,500.00'],
    [t("Transport allowance"), '1,000.00']
  ];
  return (
    <div dir="ltr" className="rounded-md bg-white border border-ink-200 shadow-[0_24px_50px_-18px_rgba(16,24,40,0.35)] text-[9px] overflow-hidden select-none">
      <div className="h-1.5 bg-brand-700" />
      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2 border-b border-ink-200 pb-2">
          <div>
            <p className="font-semibold text-ink-900 text-[11px]">Al Noor Trading LLC</p>
            <p className="text-ink-400">Business Bay, Dubai</p>
          </div>
          <div className="text-end">
            <p className="font-semibold text-brand-700 uppercase tracking-wider">{t("Payslip")}</p>
            <p className="text-ink-400">{t("December 2026")}</p>
          </div>
        </div>
        <p className="text-ink-500">
          {t("Employee")}: <span className="font-semibold text-ink-800">Omar Haddad</span>
        </p>
        <div className="space-y-1">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between">
              <span className="text-ink-500">{label}</span>
              <span className="tabular-nums text-ink-800">{value}</span>
            </div>
          ))}
          <div className="flex justify-between border-t border-ink-800 pt-1 font-semibold text-ink-900">
            <span>{t("Net pay")}</span>
            <span className="tabular-nums">13,500.00 AED</span>
          </div>
        </div>
        <div className="flex items-end justify-between pt-1">
          <div>
            <Signature className="h-8 w-24 text-ink-800" animate />
            <div className="border-t border-ink-300 w-24 pt-0.5 text-ink-500">Ahmed Al Mansouri</div>
          </div>
          <span className="-rotate-12 inline-block">
            <Stamp className="h-14 w-14 text-brand-700" animate />
          </span>
        </div>
      </div>
    </div>
  );
}

// Clock in and out.
export function AttendanceArt() {
  const rows = [
    [PEOPLE[0], '08:02', t("On shift")],
    [PEOPLE[2], '07:45', t("On shift")],
    [PEOPLE[4], '09:10', t("On shift")],
    [PEOPLE[1], '—', t("Annual Leave")]
  ];
  return (
    <div dir="ltr" className="rounded-xl border border-ink-200 bg-white shadow-sm text-[11px] overflow-hidden">
      <div className="px-4 py-3 border-b border-ink-100 flex items-center justify-between">
        <span className="font-semibold text-ink-900 flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-brand-600" /> {t("Attendance today")}
        </span>
        <span className="text-ink-500 tabular-nums">41 / 48</span>
      </div>
      {rows.map(([person, time, state]) => (
        <div key={person.name} className="px-4 py-2.5 flex items-center gap-3 border-b border-ink-100 last:border-0">
          <Initials person={person} />
          <div className="min-w-0">
            <p className="font-semibold text-ink-800 truncate">{person.name}</p>
            <p className="text-ink-400 text-[10px]">{person.role}</p>
          </div>
          <span className="ms-auto tabular-nums text-ink-600">{time}</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${time === '—' ? 'bg-sand-100 text-sand-800' : 'bg-sage-50 text-sage-700'}`}>{state}</span>
        </div>
      ))}
    </div>
  );
}

// Reminders before papers expire.
export function RemindersArt() {
  const rows = [
    [PEOPLE[4], t("Visa expires in 12 days")],
    [PEOPLE[3], t("Emirates ID expires in 21 days")],
    [PEOPLE[1], t("Probation ends next week")]
  ];
  return (
    <div dir="ltr" className="rounded-xl border border-ink-200 bg-white shadow-sm text-[11px] overflow-hidden">
      <div className="px-4 py-3 border-b border-ink-100 font-semibold text-ink-900">{t("Reminders")}</div>
      {rows.map(([person, text]) => (
        <div key={person.name} className="px-4 py-2.5 flex items-center gap-3 border-b border-ink-100 last:border-0">
          <Initials person={person} />
          <div className="min-w-0">
            <p className="font-semibold text-ink-800 truncate">{person.name}</p>
            <p className="text-ink-500">{text}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// The employee's own phone view.
export function PhoneArt() {
  return (
    <div dir="ltr" className="w-[210px] rounded-[28px] border-[6px] border-ink-900 bg-cream-50 overflow-hidden shadow-[0_24px_50px_-18px_rgba(16,24,40,0.4)] text-[10px] select-none">
      <div className="bg-brand-800 brand-panel text-white px-4 pt-5 pb-4">
        <p className="text-white/60">{t("Good morning")}</p>
        <p className="text-sm font-semibold">Omar Haddad</p>
        <div className="mt-3 rounded-lg bg-white/10 p-3 flex items-center justify-between">
          <div>
            <p className="text-white/60">{t("Clocked in at")}</p>
            <p className="text-base font-semibold tabular-nums">07:45</p>
          </div>
          <span className="px-2.5 py-1.5 rounded-md bg-white text-brand-800 font-semibold">{t("Clock out")}</span>
        </div>
      </div>
      <div className="p-3 space-y-2">
        {[
          [Check, t("Annual Leave approved"), t("20 – 22 Dec")],
          [FileText, t("Payslip ready"), t("December 2026")],
          [Users, t("Team meeting"), t("Today, 2:00 PM")]
        ].map(([Icon, title, sub]) => (
          <div key={title} className="rounded-lg bg-white border border-ink-200 p-2.5 flex items-center gap-2.5">
            <span className="h-7 w-7 rounded-md bg-brand-50 text-brand-700 flex items-center justify-center">
              <Icon className="w-3.5 h-3.5" />
            </span>
            <div>
              <p className="font-semibold text-ink-800">{title}</p>
              <p className="text-ink-400">{sub}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
