import { useState } from 'react';
import { CalendarDays, Cake, ChevronLeft, ChevronRight, Plane, Plus, Sparkles, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { can } from '../../lib/config';
import { getLocalDateString } from '../../lib/dates';
import { useToast } from '../../components/toastContext';
import { Field, Modal, ModalFooter, inputClass } from '../../components/ui';
import { buttonClass } from '../../components/styles';

const KINDS = {
  event: { label: 'Company event', dot: 'bg-brand-600', chip: 'bg-brand-50 text-brand-800 ring-brand-100', icon: Sparkles },
  leave: { label: 'On leave', dot: 'bg-sage-500', chip: 'bg-sage-50 text-sage-800 ring-sage-200', icon: Plane },
  birthday: { label: 'Birthday', dot: 'bg-sand-400', chip: 'bg-sand-50 text-sand-800 ring-sand-200', icon: Cake }
};
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const EVENT_TYPES = ['Meeting', 'Holiday', 'Celebration', 'Training', 'Announcement'];

// Everything that happens on each day of the shown month.
function buildItems({ year, month, events, leaveRequests, employees }) {
  const items = {};
  const add = (date, item) => (items[date] = [...(items[date] || []), item]);
  const inMonth = (d) => d.getFullYear() === year && d.getMonth() === month;

  events.forEach((ev) => {
    const d = new Date(`${ev.event_date}T00:00:00`);
    if (inMonth(d)) add(ev.event_date, { kind: 'event', id: `e${ev.id}`, title: ev.title || ev.name, sub: ev.event_type, raw: ev });
  });

  const names = new Map(employees.map((e) => [String(e.id), e.name]));
  leaveRequests
    .filter((l) => l.status === 'Approved' && l.start_date && l.end_date)
    .forEach((l) => {
      for (let d = new Date(`${l.start_date}T00:00:00`); d <= new Date(`${l.end_date}T00:00:00`); d.setDate(d.getDate() + 1)) {
        if (inMonth(d)) add(getLocalDateString(d), { kind: 'leave', id: `l${l.id}-${d.getDate()}`, title: names.get(String(l.employee_id)) || 'Employee', sub: l.leave_type });
      }
    });

  employees
    .filter((e) => e.birth_date && e.is_activated !== false)
    .forEach((e) => {
      const b = new Date(`${e.birth_date}T00:00:00`);
      if (b.getMonth() === month) add(getLocalDateString(new Date(year, month, b.getDate())), { kind: 'birthday', id: `b${e.id}`, title: e.name, sub: 'Birthday' });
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
    showToast('Event added. Everyone can see it in their workspace.');
    onClose();
  };

  return (
    <Modal title="Add company event" subtitle="Shown to every employee in their workspace." onClose={onClose} size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Title">
          <input name="title" required autoFocus placeholder="e.g. Team lunch" className={inputClass} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date">
            <input name="event_date" type="date" required defaultValue={date} className={inputClass} />
          </Field>
          <Field label="Type">
            <select name="event_type" className={inputClass}>
              {EVENT_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
        </div>
        <ModalFooter onCancel={onClose} submitLabel="Add event" busy={busy} />
      </form>
    </Modal>
  );
}

export default function CalendarTab({ data, role }) {
  const showToast = useToast();
  const today = getLocalDateString();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selected, setSelected] = useState(today);
  const [adding, setAdding] = useState(null);
  const canEdit = can(role, 'manageEmployees');

  const { year, month } = cursor;
  const items = buildItems({ year, month, events: data.events, leaveRequests: data.leaveRequests, employees: data.employees });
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
    if (!window.confirm(`Remove "${ev.title || ev.name}" from the calendar?`)) return;
    const { error } = await supabase.from('company_events').delete().eq('id', ev.id);
    if (error) return showToast(error.message, 'error');
    showToast('Event removed');
  };

  const selectedItems = items[selected] || [];
  const monthLabel = new Date(year, month, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const upcoming = data.events.filter((ev) => ev.event_date >= today).slice(0, 6);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_20rem] gap-6 text-xs">
      <div className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2">
            <button onClick={() => move(-1)} aria-label="Previous month" className="p-2 rounded-lg hover:bg-cream-200 cursor-pointer">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h3 className="font-display text-xl font-semibold text-ink-900 w-44 text-center">{monthLabel}</h3>
            <button onClick={() => move(1)} aria-label="Next month" className="p-2 rounded-lg hover:bg-cream-200 cursor-pointer">
              <ChevronRight className="w-4 h-4" />
            </button>
            <button onClick={goToday} className={`${buttonClass.secondary} !py-1.5 text-xs`}>
              Today
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {Object.entries(KINDS).map(([key, k]) => (
              <span key={key} className="flex items-center gap-1.5 text-ink-500">
                <span className={`h-2 w-2 rounded-full ${k.dot}`} /> {k.label}
              </span>
            ))}
            {canEdit && (
              <button onClick={() => setAdding(selected)} className={`${buttonClass.primary} !py-1.5 text-xs`}>
                <Plus className="w-4 h-4" /> Event
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-7 gap-px rounded-2xl overflow-hidden bg-cream-300 ring-1 ring-cream-300">
          {WEEKDAYS.map((d) => (
            <div key={d} className="bg-cream-100 py-2 text-center text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-500">
              {d}
            </div>
          ))}
          {cells.map((day, i) => {
            if (!day) return <div key={`x${i}`} className="bg-cream-50/70 min-h-20 sm:min-h-24" />;
            const date = getLocalDateString(new Date(year, month, day));
            const list = items[date] || [];
            const isToday = date === today;
            const isSelected = date === selected;
            return (
              <button
                key={date}
                onClick={() => setSelected(date)}
                className={`relative bg-white min-h-20 sm:min-h-24 p-1.5 sm:p-2 text-left align-top transition cursor-pointer hover:bg-cream-50 ${isSelected ? 'ring-2 ring-inset ring-brand-400 z-10' : ''}`}
              >
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold ${
                    isToday ? 'bg-brand-600 text-white' : 'text-ink-700'
                  }`}
                >
                  {day}
                </span>
                <span className="mt-1 hidden sm:flex flex-col gap-0.5">
                  {list.slice(0, 2).map((it) => (
                    <span key={it.id} className={`truncate rounded px-1.5 py-0.5 text-[10px] ring-1 ring-inset ${KINDS[it.kind].chip}`}>
                      {it.title}
                    </span>
                  ))}
                  {list.length > 2 && <span className="text-[10px] text-ink-400 px-1">+{list.length - 2} more</span>}
                </span>
                {list.length > 0 && (
                  <span className="sm:hidden absolute bottom-1.5 left-1.5 flex gap-0.5">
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
          <h3 className="font-display text-[15px] font-semibold text-ink-900">
            {new Date(`${selected}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
          </h3>
          {selectedItems.length === 0 ? (
            <p className="text-ink-400 py-4 text-center">Nothing on this day.</p>
          ) : (
            selectedItems.map((it) => {
              const Icon = KINDS[it.kind].icon;
              return (
                <div key={it.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-cream-50 border border-cream-300">
                  <span className={`p-2 rounded-lg ring-1 ring-inset ${KINDS[it.kind].chip}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink-900 truncate">{it.title}</span>
                    <span className="block text-[10px] text-ink-400">{it.sub || KINDS[it.kind].label}</span>
                  </span>
                  {it.kind === 'event' && canEdit && (
                    <button onClick={() => removeEvent(it.raw)} aria-label="Remove event" className="p-1.5 rounded-lg text-ink-400 hover:text-brand-700 hover:bg-brand-50 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })
          )}
          {canEdit && (
            <button onClick={() => setAdding(selected)} className={`${buttonClass.secondary} w-full text-xs`}>
              <Plus className="w-4 h-4" /> Add event on this day
            </button>
          )}
        </div>

        <div className="card p-5 space-y-3">
          <h3 className="font-display text-[15px] font-semibold text-ink-900 flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-brand-600" /> Coming up
          </h3>
          {upcoming.length === 0 ? (
            <p className="text-ink-400 py-2">No upcoming events.</p>
          ) : (
            upcoming.map((ev) => {
              const d = new Date(`${ev.event_date}T00:00:00`);
              return (
                <div key={ev.id} className="flex items-center gap-3">
                  <span className="w-11 shrink-0 rounded-xl bg-cream-100 ring-1 ring-cream-300 text-center py-1">
                    <span className="block text-[9px] uppercase text-brand-600 font-semibold">{d.toLocaleDateString('en-GB', { month: 'short' })}</span>
                    <span className="block font-display text-base font-semibold text-ink-900 leading-none">{d.getDate()}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink-900 truncate">{ev.title || ev.name}</span>
                    <span className="block text-[10px] text-ink-400">{ev.event_type || 'Event'}</span>
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {adding && <AddEventModal date={adding} onClose={() => setAdding(null)} />}
    </div>
  );
}
