import { useMemo, useState } from 'react';
import { Check, Search, Video } from 'lucide-react';
import { Field, Modal, inputClass } from '../components/ui';
import { buttonClass } from '../components/styles';
import { useToast } from '../components/toastContext';
import { useCalls } from './callContext';
import { MAX_PEOPLE } from './meetingEngine';
import { initials } from './format';

const DURATIONS = [15, 30, 45, 60, 90, 120];
const pad = (n) => String(n).padStart(2, '0');
const localDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function nextHalfHour() {
  const d = new Date();
  d.setMinutes(d.getMinutes() < 30 ? 30 : 60, 0, 0);
  return d;
}

// mode "schedule": pick a date and time. mode "now": start straight away.
export default function ScheduleMeetingModal({ mode = 'schedule', date, onClose }) {
  const showToast = useToast();
  const { me, directory, online, scheduleMeeting, startMeetingNow } = useCalls();
  const [form, setForm] = useState(() => {
    const start = nextHalfHour();
    return {
      title: mode === 'now' ? 'Quick meeting' : '',
      date: date ?? localDate(start),
      time: `${pad(start.getHours())}:${pad(start.getMinutes())}`,
      duration: 30,
      notes: ''
    };
  });
  const [picked, setPicked] = useState([]);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const people = useMemo(() => {
    const q = query.trim().toLowerCase();
    return directory
      .filter((p) => p.id !== me)
      .filter((p) => !q || [p.name, p.job_title, p.department].some((v) => v?.toLowerCase().includes(q)))
      .sort((a, b) => Number(online.has(b.id)) - Number(online.has(a.id)) || a.name.localeCompare(b.name));
  }, [directory, me, query, online]);

  const toggle = (id) =>
    setPicked((list) => {
      if (list.includes(id)) return list.filter((x) => x !== id);
      if (list.length >= MAX_PEOPLE - 1) {
        showToast(`A meeting can have up to ${MAX_PEOPLE} people, including you.`, 'error');
        return list;
      }
      return [...list, id];
    });

  const submit = async (e) => {
    e.preventDefault();
    if (!picked.length) return showToast('Choose at least one person to invite.', 'error');
    if (!form.title.trim()) return showToast('Give the meeting a title.', 'error');
    setBusy(true);
    try {
      if (mode === 'now') {
        await startMeetingNow({ title: form.title, invitees: picked, video: true });
        onClose();
      } else {
        const startsAt = new Date(`${form.date}T${form.time}`);
        if (Number.isNaN(startsAt.getTime())) throw new Error('Pick a valid date and time.');
        if (startsAt.getTime() < Date.now() - 5 * 60_000) throw new Error('That time has already passed.');
        const endsAt = new Date(startsAt.getTime() + Number(form.duration) * 60_000);
        await scheduleMeeting({ title: form.title, notes: form.notes, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), invitees: picked });
        showToast('Meeting scheduled. The people you invited can see it in Meetings.');
        onClose();
      }
    } catch (err) {
      showToast(err.message, 'error');
      setBusy(false);
    }
  };

  return (
    <Modal
      title={mode === 'now' ? 'Start a meeting now' : 'Schedule a meeting'}
      subtitle={mode === 'now' ? 'Everyone you invite gets a "Join" pop-up straight away.' : 'It appears in the calendar, and everyone gets a reminder when it starts.'}
      onClose={onClose}
      size="lg"
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Title">
          <input value={form.title} onChange={set('title')} maxLength={120} required placeholder="e.g. Weekly team catch-up" className={inputClass} />
        </Field>

        {mode === 'schedule' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Date">
              <input type="date" value={form.date} onChange={set('date')} required className={inputClass} />
            </Field>
            <Field label="Start time">
              <input type="time" value={form.time} onChange={set('time')} required className={inputClass} />
            </Field>
            <Field label="Length">
              <select value={form.duration} onChange={set('duration')} className={inputClass}>
                {DURATIONS.map((m) => (
                  <option key={m} value={m}>
                    {m < 60 ? `${m} minutes` : m === 60 ? '1 hour' : `${m / 60} hours`}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}

        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <span className="text-ink-600 font-semibold">Invite people</span>
            <span className="text-[10px] text-ink-400">
              {picked.length} of {MAX_PEOPLE - 1} max
            </span>
          </div>
          <div className="relative mb-2">
            <Search className="w-4 h-4 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, job or department" className={`${inputClass} pl-9`} />
          </div>
          <ul className="border border-ink-200 rounded-md divide-y divide-ink-200 max-h-56 overflow-y-auto bg-white">
            {people.map((p) => {
              const on = picked.includes(p.id);
              return (
                <li key={p.id}>
                  <button type="button" onClick={() => toggle(p.id)} className={`w-full flex items-center gap-3 px-3 py-2 text-left cursor-pointer ${on ? 'bg-sage-50' : 'hover:bg-cream-50'}`}>
                    <span className="relative shrink-0">
                      <span className="h-8 w-8 rounded-full bg-sand-200 text-brand-800 font-display font-semibold text-xs flex items-center justify-center">{initials(p.name)}</span>
                      {online.has(p.id) && <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-sage-500 border-2 border-white" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-ink-900 truncate">{p.name}</span>
                      <span className="block text-[11px] text-ink-500 truncate">{[p.job_title, p.department].filter(Boolean).join(' · ')}</span>
                    </span>
                    <span className={`h-5 w-5 rounded border flex items-center justify-center ${on ? 'bg-sage-600 border-sage-700 text-white' : 'border-ink-300'}`}>{on && <Check className="w-3.5 h-3.5" />}</span>
                  </button>
                </li>
              );
            })}
            {people.length === 0 && <li className="py-6 text-center text-ink-400">Nobody matches that search.</li>}
          </ul>
        </div>

        {mode === 'schedule' && (
          <Field label="Notes (optional)" hint="Agenda, links or anything people should prepare.">
            <textarea value={form.notes} onChange={set('notes')} maxLength={2000} rows={3} className={inputClass} />
          </Field>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-ink-200">
          <button type="button" onClick={onClose} className={buttonClass.secondary}>
            Cancel
          </button>
          <button type="submit" disabled={busy} className={mode === 'now' ? buttonClass.success : buttonClass.primary}>
            {mode === 'now' ? (
              <>
                <Video className="w-4 h-4" /> {busy ? 'Starting…' : 'Start meeting'}
              </>
            ) : busy ? (
              'Saving…'
            ) : (
              'Schedule meeting'
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
