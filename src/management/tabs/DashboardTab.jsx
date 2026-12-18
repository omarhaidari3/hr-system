import { useEffect, useState } from 'react';
import { ArrowRight, CalendarDays, CheckCircle2, Circle, Gift, X } from 'lucide-react';
import { COMPANY, can, formatMoney } from '../../lib/config';
import { grossMonthly } from '../../lib/payroll';
import { getLocalDateString } from '../../lib/dates';
import { Avatar } from '../../components/ui';
import { LOCALE, t } from '../../i18n';

const CHECKLIST_KEY = 'hr-hide-checklist';
const clock = (value) => (value ? new Date(value).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' }) : '');
const shortDate = (value) => (value ? new Date(`${String(value).slice(0, 10)}T00:00`).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' }) : '');
const firstName = (name = '') => name.split(' ')[0];

function Panel({ title, right, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-ink-100">
        <h3 className="font-semibold text-[15px] text-ink-900">{title}</h3>
        {right}
      </div>
      {children}
    </section>
  );
}

// Counts up to the number once, quickly, when the dashboard opens.
function useCountUp(text) {
  const target = Number(String(text).replace(/,/g, ''));
  const countable = Number.isFinite(target) && target > 0 && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [shown, setShown] = useState(countable ? 0 : target);
  useEffect(() => {
    if (!countable) return;
    let frame;
    const start = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - start) / 900);
      setShown(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    // If the device is busy and frames stall, still show the real number.
    const done = setTimeout(() => setShown(target), 1000);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(done);
    };
  }, [target, countable]);
  return Number.isFinite(target) ? (countable ? shown : target).toLocaleString() : text;
}

function Stat({ label, value, note, onClick }) {
  const [raw, unit] = String(value).split(' ');
  const number = useCountUp(raw);
  return (
    <button onClick={onClick} disabled={!onClick} className="card spotlight p-5 text-start transition-[border-color,transform] duration-200 enabled:hover:border-ink-300 enabled:hover:-translate-y-px enabled:cursor-pointer group">
      <p className="text-xs font-medium text-ink-500">{label}</p>
      <p className={`mt-2 font-semibold text-ink-900 tabular-nums whitespace-nowrap ${raw.length > 5 ? 'text-2xl' : 'text-3xl'}`}>
        {number}
        {unit && <span className="ms-1 text-xs font-medium text-ink-500">{unit}</span>}
      </p>
      <p className="mt-1 text-xs text-ink-500 flex items-center justify-between gap-2">
        {note}
        {onClick && <ArrowRight className="w-3.5 h-3.5 text-ink-300 group-hover:text-brand-600 transition-colors rtl:rotate-180" />}
      </p>
    </button>
  );
}

// Next birthday within the coming days, as a date string, or null.
function upcomingBirthday(birthDate, days) {
  if (!birthDate) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [, m, d] = String(birthDate).slice(0, 10).split('-').map(Number);
  for (const year of [today.getFullYear(), today.getFullYear() + 1]) {
    const date = new Date(year, m - 1, d);
    const diff = (date - today) / 86400000;
    if (diff >= 0 && diff <= days) return getLocalDateString(date);
  }
  return null;
}

// compact: the phone home already shows the team row and the requests feed above this.
export default function DashboardTab({ data, role, profile, goTo, onEdit, onPerson, compact = false }) {
  const { employees, attendanceLogs, leaveRequests, generalRequests, officialDocs, events } = data;
  const [hideChecklist, setHideChecklist] = useState(() => localStorage.getItem(CHECKLIST_KEY) === '1');

  const active = employees.filter((e) => e.is_activated !== false);
  const byId = new Map(employees.map((e) => [String(e.id), e]));
  const logs = new Map(attendanceLogs.map((l) => [String(l.employee_id), l]));
  const onShift = active.filter((e) => logs.get(String(e.id))?.clock_in && !logs.get(String(e.id))?.clock_out);
  const payroll = active.reduce((sum, e) => sum + grossMonthly(e), 0);

  // Everything waiting for a decision from this person.
  const waiting = [
    ...(can(role, 'approveLeave') ? leaveRequests.filter((r) => r.status === 'Pending').map((r) => ({ key: `l${r.id}`, row: r, what: t(r.type || r.leave_type || 'Leave'), tab: 'leaves' })) : []),
    ...(can(role, 'approveRequests')
      ? generalRequests.filter((r) => r.status === 'Pending').map((r) => ({ key: `g${r.id}`, row: r, what: `${t(r.category)}${Number(r.amount) > 0 ? ` · ${formatMoney(r.amount)}` : ''}`, tab: 'requests' }))
      : []),
    ...(can(role, 'certifyDocuments') ? officialDocs.filter((d) => d.status === 'Pending').map((d) => ({ key: `d${d.id}`, row: d, what: t(d.doc_type), tab: 'documents' })) : [])
  ].sort((a, b) => String(b.row.created_at).localeCompare(String(a.row.created_at)));

  const today = getLocalDateString();
  const coming = [
    ...events.filter((ev) => ev.event_date >= today).map((ev) => ({ key: `e${ev.id}`, date: ev.event_date, title: ev.title || ev.name, sub: t(ev.event_type || 'Event'), icon: CalendarDays })),
    ...active
      .map((e) => ({ e, date: upcomingBirthday(e.birth_date, 30) }))
      .filter((b) => b.date)
      .map(({ e, date }) => ({ key: `b${e.id}`, date, title: e.name, sub: t("Birthday"), icon: Gift, person: e }))
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  const departments = Object.entries(
    active.reduce((counts, e) => {
      const dept = e.department || 'Other';
      return { ...counts, [dept]: (counts[dept] || 0) + 1 };
    }, {})
  ).sort((a, b) => b[1] - a[1]);
  const biggest = departments[0]?.[1] || 1;

  const steps = [
    { done: Boolean(COMPANY.logo_url), label: t("Add your logo and colour"), go: () => goTo('company') },
    { done: employees.length > 1, label: t("Add your first team member"), go: () => onEdit({}) },
    { done: Boolean(COMPANY.documents?.signature_path), label: t("Upload your signature and stamp"), go: () => goTo('company') },
    { done: Boolean(COMPANY.slug), label: t("Choose your staff sign-in link"), go: () => goTo('company') },
    { done: events.length > 0, label: t("Add a company event"), go: () => goTo('calendar') }
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const showChecklist = can(role, 'manageEmployees') && !hideChecklist && doneCount < steps.length;
  const hide = () => {
    localStorage.setItem(CHECKLIST_KEY, '1');
    setHideChecklist(true);
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? t("Good morning") : hour < 18 ? t("Good afternoon") : t("Good evening");
  const summary =
    waiting.length === 0
      ? t("Nothing is waiting for you. {v0} of {v1} people are on shift.", { v0: onShift.length, v1: active.length })
      : t("{v0} requests are waiting for you, and {v1} of {v2} people are on shift.", { v0: waiting.length, v1: onShift.length, v2: active.length });

  return (
    <div className="space-y-6">
      {/* Welcome */}
      {!compact && (
      <section className="relative overflow-hidden rounded-2xl bg-brand-800 brand-panel text-white px-6 sm:px-8 py-7 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="absolute inset-0 welcome-lines pointer-events-none" aria-hidden="true" />
        <div className="relative space-y-2 max-w-xl">
          <p className="text-xs text-white/60">{COMPANY.name}</p>
          <h2 className="heading-display text-3xl sm:text-[2.1rem] leading-tight">
            {greeting}
            {t(",")} {firstName(profile?.name)}
          </h2>
          <p className="text-sm text-white/75">{summary}</p>
        </div>
        <div className="relative flex flex-wrap items-center gap-4">
          {onShift.length > 0 && (
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2 rtl:space-x-reverse">
                {onShift.slice(0, 5).map((e) => (
                  <span key={e.id} title={e.name} className="rounded-full ring-2 ring-brand-800">
                    <Avatar url={e.avatar} name={e.name} className="h-8 w-8 rounded-full text-[11px]" />
                  </span>
                ))}
              </div>
              <span className="text-xs text-white/70">{t("On shift now")}</span>
            </div>
          )}
          {waiting.length > 0 && (
            <button onClick={() => goTo(waiting[0].tab)} className="px-4 py-2 rounded-lg bg-white text-brand-800 text-sm font-semibold hover:bg-white/90 transition-colors cursor-pointer">
              {t("Review requests")}
            </button>
          )}
        </div>
      </section>
      )}

      {/* Numbers */}
      <div className="stagger grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label={t("Headcount")} value={active.length} note={t("Active employees")} onClick={() => goTo('employees')} />
        <Stat label={t("On shift now")} value={onShift.length} note={t("{v0}% of the team", { v0: active.length ? Math.round((onShift.length / active.length) * 100) : 0 })} onClick={() => goTo('attendance')} />
        <Stat label={t("Waiting for you")} value={waiting.length} note={t("Requests to decide")} onClick={waiting.length ? () => goTo(waiting[0].tab) : null} />
        {can(role, 'viewSalaries') ? (
          <Stat label={t("Monthly payroll")} value={formatMoney(payroll)} note={t("Salaries + allowances")} onClick={() => goTo('payroll')} />
        ) : (
          <Stat label={t("Coming up")} value={coming.length} note={t("Events and birthdays")} onClick={() => goTo('calendar')} />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          {!compact && (
          <Panel title={t("Waiting for you")} right={waiting.length > 0 && <span className="text-xs text-ink-500">{waiting.length}</span>}>
            {waiting.length === 0 ? (
              <div className="px-5 py-10 text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 mx-auto text-brand-500" />
                <p className="font-semibold text-ink-800">{t("You're all caught up")}</p>
                <p className="text-xs text-ink-500">{t("New leave, advance and letter requests will show here.")}</p>
              </div>
            ) : (
              <ul className="text-sm">
                {waiting.slice(0, 6).map(({ key, row, what, tab }) => {
                  const person = byId.get(String(row.employee_id));
                  return (
                    <li key={key} className="flex items-center gap-3 px-5 py-3 border-b border-ink-100 last:border-0">
                      <Avatar url={person?.avatar} name={row.employee_name || person?.name} className="h-9 w-9 rounded-full text-xs" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-ink-900 truncate">{row.employee_name || person?.name}</p>
                        <p className="text-xs text-ink-500 truncate">{what}</p>
                      </div>
                      <span className="hidden sm:block text-xs text-ink-400 whitespace-nowrap">{shortDate(row.created_at)}</span>
                      <button onClick={() => goTo(tab)} className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-ink-300 text-ink-700 hover:bg-ink-50 cursor-pointer">
                        {t("Review")}
                      </button>
                    </li>
                  );
                })}
                {waiting.length > 6 && <li className="px-5 py-3 text-xs text-ink-500">{t("And {v0} more", { v0: waiting.length - 6 })}</li>}
              </ul>
            )}
          </Panel>
          )}

          <Panel
            title={t("Today")}
            right={
              <button onClick={() => goTo('attendance')} className="text-xs font-semibold text-brand-700 hover:text-brand-800 cursor-pointer">
                {t("Attendance")}
              </button>
            }
          >
            {active.length === 0 ? (
              <p className="px-5 py-10 text-center text-xs text-ink-500">{t("No employees yet.")}</p>
            ) : (
              <ul className="grid xl:grid-cols-2 text-sm">
                {active.slice(0, 10).map((e) => {
                  const log = logs.get(String(e.id));
                  const state = log?.clock_in && !log?.clock_out ? 'on' : log?.clock_in ? 'done' : 'out';
                  return (
                    <li key={e.id} className="border-b border-ink-100 xl:odd:border-e">
                      <button onClick={() => onPerson(e)} className="w-full flex items-center gap-3 px-5 py-3 text-start hover:bg-cream-50 cursor-pointer">
                        <Avatar url={e.avatar} name={e.name} className="h-9 w-9 rounded-full text-xs" />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-ink-900 truncate">{e.name}</p>
                          <p className="text-xs text-ink-500 truncate">{e.role || t(e.department || 'Other')}</p>
                        </div>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${
                            state === 'on' ? 'bg-sage-50 text-sage-700' : 'bg-sand-50 text-sand-700'
                          }`}
                        >
                          {state === 'on' ? t("In since {v0}", { v0: clock(log.clock_in) }) : state === 'done' ? t("Finished") : t("Not in")}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          {showChecklist && (
            <Panel
              title={t("Getting started")}
              right={
                <button onClick={hide} aria-label={t("Hide")} title={t("Hide")} className="p-1 text-ink-400 hover:text-ink-700 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              }
            >
              <div className="px-5 pt-4">
                <div className="flex justify-between text-xs text-ink-500 mb-1.5">
                  <span>{t("{v0} of {v1} done", { v0: doneCount, v1: steps.length })}</span>
                </div>
                <div className="h-1.5 rounded-full bg-ink-100 overflow-hidden">
                  <div className="h-full bg-brand-600 rounded-full transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
                </div>
              </div>
              <ul className="p-2">
                {steps.map((step) => (
                  <li key={step.label}>
                    <button
                      onClick={step.go}
                      disabled={step.done}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-start text-sm enabled:hover:bg-cream-50 enabled:cursor-pointer"
                    >
                      {step.done ? <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0" /> : <Circle className="w-4 h-4 text-ink-300 shrink-0" />}
                      <span className={step.done ? 'text-ink-400 line-through' : 'text-ink-800 font-medium'}>{step.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel
            title={t("Coming up")}
            right={
              <button onClick={() => goTo('calendar')} className="text-xs font-semibold text-brand-700 hover:text-brand-800 cursor-pointer">
                {t("Calendar")}
              </button>
            }
          >
            {coming.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-ink-500">{t("No events or birthdays in the next 30 days.")}</p>
            ) : (
              <ul className="text-sm">
                {coming.map((item) => (
                  <li key={item.key} className="flex items-center gap-3 px-5 py-3 border-b border-ink-100 last:border-0">
                    <div className="w-11 shrink-0 rounded-lg border border-ink-200 text-center py-1 bg-white">
                      <p className="text-[10px] uppercase text-brand-700 font-semibold leading-none">
                        {new Date(`${item.date}T00:00`).toLocaleDateString(LOCALE, { month: 'short' })}
                      </p>
                      <p className="text-base font-semibold text-ink-900 leading-tight">{Number(item.date.slice(8, 10))}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-ink-900 truncate">{item.title}</p>
                      <p className="text-xs text-ink-500 flex items-center gap-1.5">
                        <item.icon className="w-3 h-3" /> {item.sub}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title={t("Team by department")}>
            {departments.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-ink-500">{t("No employees yet.")}</p>
            ) : (
              <ul className="px-5 py-4 space-y-3">
                {departments.map(([dept, count]) => (
                  <li key={dept}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-ink-700 font-medium">{t(dept)}</span>
                      <span className="text-ink-500 tabular-nums">{count}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-ink-100 overflow-hidden">
                      <div className="h-full bg-brand-600 rounded-full" style={{ width: `${(count / biggest) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
