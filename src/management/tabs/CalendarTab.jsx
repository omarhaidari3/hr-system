import { useState } from 'react';
import { CalendarDays, CalendarPlus, Cake, ChevronLeft, ChevronRight, FileWarning, Flag, Plane, Plus, Settings2, Sparkles, Trash2, Video } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { COMPANY, can, EXPIRY_DOCS } from '../../lib/config';
import { isUAE } from '../../lib/countries';
import { getLocalDateString } from '../../lib/dates';
import { useWorkCalendar } from '../../lib/useWorkCalendar';
import { UAE_FIXED_HOLIDAYS, WEEKDAYS, datesBetween, isoDay } from '../../lib/workCalendar';
import { useToast } from '../../components/toastContext';
import { Field, Modal, ModalFooter, inputClass } from '../../components/ui';
import { buttonClass } from '../../components/styles';
import { useCalls } from '../../calls/callContext';
import { meetingIsOpen } from '../../calls/meetingEngine';
import { useNow } from '../../calls/format';
import ScheduleMeetingModal from '../../calls/ScheduleMeetingModal';
import { t, LOCALE } from '../../i18n';

const KINDS = {
  meeting: { label: t("Meeting"), dot: 'bg-ink-900', chip: 'bg-ink-900 text-cream-50 border-ink-900', icon: Video },
  event: { label: t("Company event"), dot: 'bg-brand-600', chip: 'bg-brand-50 text-brand-800 border-brand-200', icon: Sparkles },
  holiday: { label: t("Public holiday"), dot: 'bg-ink-700', chip: 'bg-ink-100 text-ink-800 border-ink-300', icon: Flag },
  leave: { label: t("On leave"), dot: 'bg-sage-500', chip: 'bg-sage-50 text-sage-800 border-sage-200', icon: Plane },
  expiry: { label: t("Expiry / contract"), dot: 'bg-sand-500', chip: 'bg-sand-50 text-sand-900 border-sand-300', icon: FileWarning },
  birthday: { label: t("Birthday"), dot: 'bg-sand-300', chip: 'bg-cream-100 text-sand-800 border-sand-200', icon: Cake }
};
const EVENT_TYPES = ['Meeting', 'Celebration', 'Training', 'Announcement', 'Holiday'];

// Dates HR must act on, per person.
const EXPIRY_FIELDS = [
  ...EXPIRY_DOCS.map(([field, label]) => [field, t("{v0} expires", { v0: t(label) })]),
  ['contract_end', t("Contract ends")],
  ['probation_end', t("Probation ends")]
];

// Everything that happens between two dates, by day.
const clock = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function buildItems({ from, to, events, holidays, leaveRequests, employees, meetings = [] }) {
  const items = {};
  const add = (date, item) => {
    if (date >= from && date <= to) items[date] = [...(items[date] || []), item];
  };

  holidays.forEach((h) => add(String(h.holiday_date).slice(0, 10), { kind: 'holiday', id: `h${h.id}`, title: h.name, sub: t("Public holiday"), raw: h }));
  meetings.forEach((m) => add(getLocalDateString(new Date(m.starts_at)), { kind: 'meeting', id: `m${m.id}`, title: m.title, sub: `${clock(m.starts_at)}–${clock(m.ends_at)} · Meeting`, raw: m }));
  events.forEach((ev) => add(ev.event_date, { kind: 'event', id: `e${ev.id}`, title: ev.title || ev.name, sub: ev.event_type, raw: ev }));

  const names = new Map(employees.map((e) => [String(e.id), e.name]));
  leaveRequests
    .filter((l) => l.status === 'Approved' && l.start_date && l.end_date && l.start_date <= to && l.end_date >= from)
    .forEach((l) =>
      datesBetween(l.start_date, l.end_date).forEach((d) =>
        add(d, { kind: 'leave', id: `l${l.id}-${d}`, title: names.get(String(l.employee_id)) || l.employee_name || t("Employee"), sub: t(l.type || l.leave_type || 'Leave') })
      )
    );

  const active = employees.filter((e) => e.is_activated !== false);
  active.forEach((e) => {
    EXPIRY_FIELDS.forEach(([field, label]) => {
      if (e[field]) add(String(e[field]).slice(0, 10), { kind: 'expiry', id: `${field}-${e.id}`, title: e.name, sub: label, person: e });
    });
    if (e.birth_date) {
      const [, m, d] = e.birth_date.split('-');
      [from.slice(0, 4), to.slice(0, 4)].forEach((y) => add(`${y}-${m}-${d}`, { kind: 'birthday', id: `b${e.id}-${y}`, title: e.name, sub: t("Birthday") }));
    }
  });

  return items;
}

function AddEventModal({ date, onClose }) {
  const showToast = useToast();
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    setBusy(true);
    const { error } = await supabase.from('company_events').insert([{ title: fd.get('title').trim(), event_date: fd.get('event_date'), event_type: fd.get('event_type') }]);
    setBusy(false);
    if (error) return showToast(error.message, 'error');
    showToast(t("Event added. Everyone can see it in their workspace."));
    onClose();
  };

  return (
    <Modal title={t("Add company event")} subtitle={t("Shown to every employee in their workspace.")} onClose={onClose} size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label={t("Title")}>
          <input name="title" required autoFocus placeholder={t("e.g. Team lunch")} className={inputClass} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("Date")}>
            <input name="event_date" type="date" required defaultValue={date} className={inputClass} />
          </Field>
          <Field label={t("Type")}>
            <select name="event_type" className={inputClass}>
              {EVENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(type)}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <p className="text-ink-500">{t("A public holiday (a day off for everyone) goes under Work week & holidays instead, so leave and payroll skip it.")}</p>
        <ModalFooter onCancel={onClose} submitLabel={t("Add event")} busy={busy} />
      </form>
    </Modal>
  );
}

// Which days are the weekend, and the public holiday list.
function WorkCalendarModal({ calendar, year, onClose }) {
  const showToast = useToast();
  const [weekend, setWeekend] = useState(calendar.weekend);
  const [busy, setBusy] = useState(false);
  const yearHolidays = calendar.holidays
    .filter((h) => String(h.holiday_date).startsWith(String(year)))
    .sort((a, b) => String(a.holiday_date).localeCompare(String(b.holiday_date)));

  const toggleDay = (n) => setWeekend((w) => (w.includes(n) ? w.filter((d) => d !== n) : [...w, n].sort()));

  const saveWeekend = async () => {
    if (weekend.length > 3) return showToast(t("Pick at most 3 weekend days."), 'error');
    setBusy(true);
    const { error } = await supabase.from('company_settings').update({ weekend_days: weekend, updated_at: new Date().toISOString() }).eq('company_id', COMPANY.id);
    setBusy(false);
    if (error) return showToast(error.message, 'error');
    calendar.reload();
    showToast(t("Weekend saved. Leave and payroll now skip these days."));
  };

  const addHolidays = async (rows) => {
    setBusy(true);
    const { error } = await supabase.from('public_holidays').upsert(rows, { onConflict: 'company_id,holiday_date' });
    setBusy(false);
    if (error) return showToast(error.message, 'error');
    calendar.reload();
    showToast(rows.length > 1 ? t("{v0} holidays added", { v0: rows.length }) : t("Holiday added"));
  };

  const addOne = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    addHolidays([{ holiday_date: fd.get('holiday_date'), name: fd.get('name').trim() }]);
    e.target.reset();
  };

  const remove = async (h) => {
    const { error } = await supabase.from('public_holidays').delete().eq('id', h.id);
    if (error) return showToast(error.message, 'error');
    calendar.reload();
  };

  return (
    <Modal title={t("Work week & holidays")} subtitle={t("Leave requests and payroll count working days only.")} onClose={onClose} size="lg">
      {!calendar.ready && (
        <p className="p-3 rounded-md border border-sand-300 bg-sand-50 text-sand-900">
          {t("The database update for this feature has not been run yet. Run")}{' '}<span className="font-mono">{t("20261213000000_contracts_payroll.sql")}</span>{' '}{t("in Supabase first, then come back here.")}
        </p>
      )}
      <section className="space-y-3">
        <h4 className="font-display text-base text-ink-900">{t("Weekend")}</h4>
        <div className="flex flex-wrap gap-1.5">
          {WEEKDAYS.map(([n, label]) => (
            <button
              key={n}
              type="button"
              onClick={() => toggleDay(n)}
              className={`w-12 py-2 rounded-md border font-semibold cursor-pointer transition-colors ${weekend.includes(n) ? 'bg-ink-800 text-cream-50 border-ink-800' : 'bg-white text-ink-700 border-ink-300 hover:bg-cream-200'}`}
            >
              {label}
            </button>
          ))}
        </div>
        {isUAE() && <p className="text-ink-500">{t("Most UAE companies have Saturday and Sunday off. Some keep Friday afternoon or Friday too.")}</p>}
        <button type="button" disabled={busy} onClick={saveWeekend} className={`${buttonClass.primary} text-xs`}>
          {t("Save weekend")}
        </button>
      </section>

      <section className="space-y-3 pt-4 border-t border-ink-200">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="font-display text-base text-ink-900">{t("Public holidays")}{' '}{year}</h4>
          {isUAE() && <button type="button" disabled={busy} onClick={() => addHolidays(UAE_FIXED_HOLIDAYS(year).map(([holiday_date, name]) => ({ holiday_date, name })))} className={`${buttonClass.secondary} !py-1.5 text-xs`}>
            {t("Add UAE fixed-date holidays")}
          </button>}
        </div>
        <p className="text-ink-500">{isUAE() ? t("Eid and other Islamic holidays move each year; add them when the government announces the dates.") : t("Add your country's public holidays, so leave and payroll skip them.")}</p>
        <form onSubmit={addOne} className="grid grid-cols-[9.5rem_1fr_auto] gap-2">
          <input name="holiday_date" type="date" required className={inputClass} />
          <input name="name" required placeholder={t("e.g. Eid Al Fitr")} className={inputClass} />
          <button type="submit" disabled={busy} className={`${buttonClass.primary} text-xs`}>
            <Plus className="w-4 h-4" />{' '}{t("Add")}
          </button>
        </form>
        <ul className="divide-y divide-ink-200 border-y border-ink-200">
          {yearHolidays.length === 0 ? (
            <li className="py-4 text-center text-ink-500">{t("No holidays for")}{' '}{year}{' '}{t("yet.")}</li>
          ) : (
            yearHolidays.map((h) => (
              <li key={h.id} className="flex items-center gap-3 py-2">
                <span className="font-mono text-ink-600 w-24">{new Date(`${h.holiday_date}T00:00:00`).toLocaleDateString(LOCALE, { day: '2-digit', month: 'short', weekday: 'short' })}</span>
                <span className="flex-1 font-semibold text-ink-900">{h.name}</span>
                <button type="button" onClick={() => remove(h)} aria-label={t("Remove {v0}", { v0: h.name })} className="p-1.5 rounded-md text-ink-400 hover:text-brand-700 hover:bg-brand-50 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))
          )}
        </ul>
      </section>
    </Modal>
  );
}

export default function CalendarTab({ data, role, onPerson }) {
  const showToast = useToast();
  const calendar = useWorkCalendar();
  const today = getLocalDateString();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selected, setSelected] = useState(today);
  const [adding, setAdding] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const canEdit = can(role, 'manageEmployees');
  const { meetings, myResponse, inRoom, joinMeeting } = useCalls();
  const now = useNow();
  const [scheduling, setScheduling] = useState(null);
  const myMeetings = meetings.filter((m) => !m.cancelled && myResponse(m) !== 'declined');

  const { year, month } = cursor;
  const monthStart = getLocalDateString(new Date(year, month, 1));
  const monthEnd = getLocalDateString(new Date(year, month + 1, 0));
  const soonDate = new Date(`${today}T00:00:00`);
  soonDate.setDate(soonDate.getDate() + 60);
  const soon = getLocalDateString(soonDate);
  const rangeFrom = monthStart < today ? monthStart : today;
  const rangeTo = monthEnd > soon ? monthEnd : soon;
  const items = buildItems({ from: rangeFrom, to: rangeTo, events: data.events, holidays: calendar.holidays, leaveRequests: data.leaveRequests, employees: data.employees, meetings: myMeetings });

  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Monday first
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  const move = (delta) => {
    const d = new Date(year, month + delta, 1);
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
  };
  const goToday = () => {
    const now = new Date();
    setCursor({ year: now.getFullYear(), month: now.getMonth() });
    setSelected(today);
  };

  const removeEvent = async (ev) => {
    if (!window.confirm(t("Remove \"{v0}\" from the calendar?", { v0: ev.title || ev.name }))) return;
    const { error } = await supabase.from('company_events').delete().eq('id', ev.id);
    if (error) return showToast(error.message, 'error');
    showToast(t("Event removed"));
  };

  const selectedItems = items[selected] || [];
  const monthLabel = new Date(year, month, 1).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' });

  // The next 60 days: events, holidays and dates HR must act on.
  const upcoming = Object.entries(items)
    .filter(([date]) => date >= today && date <= soon)
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([date, list]) => list.filter((it) => it.kind !== 'leave').map((it) => ({ ...it, date })))
    .slice(0, 10);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_21rem] gap-6 text-xs">
      <div className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <button onClick={() => move(-1)} aria-label={t("Previous month")} className="p-2 rounded-md hover:bg-cream-200 cursor-pointer">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h3 className="font-display text-xl font-semibold text-ink-900 w-44 text-center">{monthLabel}</h3>
            <button onClick={() => move(1)} aria-label={t("Next month")} className="p-2 rounded-md hover:bg-cream-200 cursor-pointer">
              <ChevronRight className="w-4 h-4" />
            </button>
            <button onClick={goToday} className={`${buttonClass.secondary} !py-1.5 text-xs`}>
              {t("Today")}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canEdit && (
              <button onClick={() => setSettingsOpen(true)} className={`${buttonClass.secondary} !py-1.5 text-xs`}>
                <Settings2 className="w-4 h-4" />{' '}{t("Work week & holidays")}
              </button>
            )}
            {canEdit && (
              <button onClick={() => setAdding(selected)} className={`${buttonClass.primary} !py-1.5 text-xs`}>
                <Plus className="w-4 h-4" />{' '}{t("Event")}
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mb-4 text-ink-600">
          {Object.entries(KINDS).map(([key, k]) => (
            <span key={key} className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${k.dot}`} /> {k.label}
            </span>
          ))}
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-4 border border-ink-300 bg-weekend" />{' '}{t("Weekend")}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-px rounded-md overflow-hidden bg-ink-200 border border-ink-200">
          {WEEKDAYS.map(([n, d]) => (
            <div key={d} className={`py-2 text-center text-[11px] font-semibold text-ink-600 ${calendar.weekend.includes(n) ? 'bg-cream-200' : 'bg-cream-100'}`}>
              {d}
            </div>
          ))}
          {cells.map((day, i) => {
            if (!day) return <div key={`x${i}`} className="bg-cream-100/60 min-h-20 sm:min-h-24" />;
            const date = getLocalDateString(new Date(year, month, day));
            const list = items[date] || [];
            const isToday = date === today;
            const isSelected = date === selected;
            const isWeekend = calendar.weekend.includes(isoDay(new Date(year, month, day)));
            const isHoliday = calendar.holidaySet.has(date);
            return (
              <button
                key={date}
                onClick={() => setSelected(date)}
                className={`relative min-h-20 sm:min-h-24 p-1.5 sm:p-2 text-start align-top transition-colors cursor-pointer ${
                  isHoliday ? 'bg-ink-100' : isWeekend ? 'bg-weekend' : 'bg-white hover:bg-cream-50'
                } ${isSelected ? 'outline-2 -outline-offset-2 outline-brand-600 z-10' : ''}`}
              >
                <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold ${isToday ? 'bg-brand-600 text-white' : isWeekend || isHoliday ? 'text-ink-400' : 'text-ink-700'}`}>
                  {day}
                </span>
                <span className="mt-1 hidden sm:flex flex-col gap-0.5">
                  {list.slice(0, 2).map((it) => (
                    <span key={it.id} className={`truncate rounded-sm border px-1.5 py-0.5 text-[10px] ${KINDS[it.kind].chip}`}>
                      {it.kind === 'expiry' ? `${it.sub.split(' ')[0]}: ${it.title}` : it.title}
                    </span>
                  ))}
                  {list.length > 2 && <span className="text-[10px] text-ink-500 px-1">+{list.length - 2}{' '}{t("more")}</span>}
                </span>
                {list.length > 0 && (
                  <span className="sm:hidden absolute bottom-1.5 start-1.5 flex gap-0.5">
                    {list.slice(0, 3).map((it) => (
                      <span key={it.id} className={`h-1.5 w-1.5 rounded-full ${KINDS[it.kind].dot}`} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-6">
        <div className="card p-5 space-y-3">
          <h3 className="font-display text-base font-semibold text-ink-900">
            {new Date(`${selected}T00:00:00`).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })}
          </h3>
          {calendar.weekend.includes(isoDay(new Date(`${selected}T00:00:00`))) && <p className="text-ink-500 italic font-display">{t("Weekend")}</p>}
          {selectedItems.length === 0 ? (
            <p className="text-ink-500 py-3 text-center">{t("Nothing on this day.")}</p>
          ) : (
            selectedItems.map((it) => {
              const Icon = KINDS[it.kind].icon;
              const Row = it.person && onPerson ? 'button' : 'div';
              return (
                <Row
                  key={it.id}
                  onClick={it.person && onPerson ? () => onPerson(it.person) : undefined}
                  className={`w-full text-start flex items-center gap-3 p-2.5 rounded-md bg-cream-50 border border-ink-200 ${Row === 'button' ? 'hover:bg-white cursor-pointer' : ''}`}
                >
                  <span className={`p-2 rounded-md border ${KINDS[it.kind].chip}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink-900 truncate">{it.title}</span>
                    <span className="block text-[11px] text-ink-500">{it.sub || KINDS[it.kind].label}</span>
                  </span>
                  {it.kind === 'meeting' && meetingIsOpen(it.raw, now) && !inRoom && (
                    <button
                      onClick={() => joinMeeting(it.raw, { video: true })}
                      className={`${buttonClass.success} !px-3 !py-1.5 text-xs`}
                    >
                      <Video className="w-4 h-4" />{' '}{t("Join")}
                    </button>
                  )}
                  {it.kind === 'event' && canEdit && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeEvent(it.raw);
                      }}
                      aria-label={t("Remove event")}
                      className="p-1.5 rounded-md text-ink-400 hover:text-brand-700 hover:bg-brand-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </Row>
              );
            })
          )}
          <button onClick={() => setScheduling(selected)} className={`${buttonClass.secondary} w-full text-xs`}>
            <CalendarPlus className="w-4 h-4" />{' '}{t("Schedule a meeting on this day")}
          </button>
          {canEdit && (
            <button onClick={() => setAdding(selected)} className={`${buttonClass.secondary} w-full text-xs`}>
              <Plus className="w-4 h-4" />{' '}{t("Add event on this day")}
            </button>
          )}
        </div>

        <div className="card p-5 space-y-3">
          <h3 className="font-display text-base font-semibold text-ink-900 flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-brand-600" />{' '}{t("Next 60 days")}
          </h3>
          {upcoming.length === 0 ? (
            <p className="text-ink-500 py-2">{t("Nothing coming up.")}</p>
          ) : (
            <ul className="divide-y divide-ink-200">
              {upcoming.map((it) => {
                const d = new Date(`${it.date}T00:00:00`);
                return (
                  <li key={it.id}>
                    <button
                      onClick={() => {
                        setCursor({ year: d.getFullYear(), month: d.getMonth() });
                        setSelected(it.date);
                      }}
                      className="w-full flex items-center gap-3 py-2 text-start hover:bg-cream-100 cursor-pointer"
                    >
                      <span className="w-11 shrink-0 border border-ink-200 bg-cream-50 text-center py-1 rounded-sm">
                        <span className="block text-[9px] uppercase text-brand-700 font-semibold">{d.toLocaleDateString(LOCALE, { month: 'short' })}</span>
                        <span className="block font-mono text-base text-ink-900 leading-none">{d.getDate()}</span>
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold text-ink-900 truncate">{it.title}</span>
                        <span className="flex items-center gap-1.5 text-[11px] text-ink-500">
                          <span className={`h-1.5 w-1.5 rounded-full ${KINDS[it.kind].dot}`} />
                          {it.sub || KINDS[it.kind].label}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {scheduling && <ScheduleMeetingModal mode="schedule" date={scheduling} onClose={() => setScheduling(null)} />}
      {adding && <AddEventModal date={adding} onClose={() => setAdding(null)} />}
      {settingsOpen && <WorkCalendarModal calendar={calendar} year={year} onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}
