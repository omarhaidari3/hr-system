import { useMemo, useState } from 'react';
import { CalendarClock, CalendarPlus, ChevronLeft, ChevronRight, Mic, Users, Video } from 'lucide-react';
import { Card } from '../components/ui';
import { buttonClass } from '../components/styles';
import { useToast } from '../components/toastContext';
import { useCalls } from './callContext';
import { meetingIsOpen } from './meetingEngine';
import ScheduleMeetingModal from './ScheduleMeetingModal';
import { useNow } from './format';
import { t, LOCALE } from '../i18n';

const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const dayLabel = (key) => new Date(`${key}T00:00:00`).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
const WEEKDAYS = [t("Mon"), t("Tue"), t("Wed"), t("Thu"), t("Fri"), t("Sat"), t("Sun")];

function ResponseChip({ value }) {
  const styles = {
    organizer: [t("You organize"), 'bg-ink-100 text-ink-700 border-ink-300'],
    accepted: [t("Going"), 'bg-sage-50 text-sage-800 border-sage-200'],
    declined: [t("Not going"), 'bg-cream-100 text-ink-500 border-ink-200'],
    pending: [t("Invited: reply"), 'bg-sand-50 text-sand-900 border-sand-300']
  };
  const [label, cls] = styles[value] ?? styles.pending;
  return <span className={`text-[10px] font-semibold border rounded-sm px-1.5 py-0.5 whitespace-nowrap ${cls}`}>{label}</span>;
}

export function MeetingRow({ m, showDate = false }) {
  const showToast = useToast();
  const { me, people, inRoom, joinMeeting, respondToMeeting, cancelMeeting, myResponse } = useCalls();
  const response = myResponse(m);
  const now = useNow();
  const ended = Date.parse(m.ends_at) < now;
  const open = meetingIsOpen(m, now);
  const guests = (m.meeting_invites ?? []).map((i) => (i.employee_id === me ? t("You") : people.get(i.employee_id)?.name ?? t("Colleague")));
  const organizer = m.organizer_id === me ? t("You") : people.get(m.organizer_id)?.name ?? t("A colleague");
  const run = (fn) => fn().catch((err) => showToast(err.message, 'error'));

  return (
    <li className={`py-3 space-y-1 ${m.cancelled || ended ? 'opacity-60' : ''}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[11px] text-ink-600 whitespace-nowrap">
          {showDate && <span className="font-sans font-semibold uppercase text-brand-700 me-1.5">{new Date(m.starts_at).toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' })}</span>}
          {time(m.starts_at)} – {time(m.ends_at)}
        </p>
        {m.cancelled ? <span className="text-[10px] font-semibold text-brand-700">{t("Cancelled")}</span> : <ResponseChip value={response} />}
      </div>
      <p className="font-semibold text-ink-900 text-[13px]">{m.title}</p>
      <p className="text-[11px] text-ink-500 flex items-start gap-1">
        <Users className="w-3 h-3 shrink-0 mt-0.5" />
        <span>
          {organizer}
          {guests.length ? `, ${guests.slice(0, 4).join(', ')}${guests.length > 4 ? ` +${guests.length - 4}` : ''}` : ''}
        </span>
      </p>
      {m.notes && <p className="text-[11px] text-ink-500 line-clamp-2">{m.notes}</p>}
      {!m.cancelled && !ended && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {open && !inRoom && response !== 'declined' && (
            <>
              <button type="button" onClick={() => joinMeeting(m, { video: true })} className={`${buttonClass.success} !px-3 !py-1.5 text-xs`}>
                <Video className="w-4 h-4" />{' '}{t("Join")}
              </button>
              <button type="button" onClick={() => joinMeeting(m, { video: false })} title={t("Join with audio only")} aria-label={t("Join with audio only")} className={`${buttonClass.secondary} !px-2.5 !py-1.5 text-xs`}>
                <Mic className="w-4 h-4" />
              </button>
            </>
          )}
          {response !== 'organizer' && response !== 'accepted' && (
            <button type="button" onClick={() => run(() => respondToMeeting(m.id, 'accepted'))} className={`${buttonClass.secondary} !px-3 !py-1.5 text-xs`}>
              {t("Accept")}
            </button>
          )}
          {response !== 'organizer' && response !== 'declined' && (
            <button type="button" onClick={() => run(() => respondToMeeting(m.id, 'declined'))} className={`${buttonClass.ghost} !px-2.5 text-xs`}>
              {t("Decline")}
            </button>
          )}
          {response === 'organizer' && (
            <button
              type="button"
              onClick={() => window.confirm(t("Cancel \"{v0}\" for everyone?", { v0: m.title })) && run(() => cancelMeeting(m.id))}
              className={`${buttonClass.ghost} !px-2.5 text-xs text-brand-700`}
            >
              {t("Cancel meeting")}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

function MonthCalendar({ meetings, selected, onSelect }) {
  const [cursor, setCursor] = useState(() => {
    const d = new Date(`${selected}T00:00:00`);
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const { year, month } = cursor;
  const today = dayKey(new Date(useNow(60_000)));
  const counts = useMemo(() => {
    const map = {};
    meetings.filter((m) => !m.cancelled).forEach((m) => {
      const k = dayKey(new Date(m.starts_at));
      map[k] = (map[k] ?? 0) + 1;
    });
    return map;
  }, [meetings]);
  const first = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const move = (delta) => {
    const d = new Date(year, month + delta, 1);
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button type="button" onClick={() => move(-1)} aria-label={t("Previous month")} className="p-1.5 rounded-md hover:bg-cream-200 cursor-pointer">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <p className="font-display font-semibold text-ink-900">{new Date(year, month, 1).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' })}</p>
        <button type="button" onClick={() => move(1)} aria-label={t("Next month")} className="p-1.5 rounded-md hover:bg-cream-200 cursor-pointer">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((d) => (
          <span key={d} className="text-[10px] font-semibold text-ink-500 py-1">
            {d}
          </span>
        ))}
        {cells.map((day, i) => {
          if (!day) return <span key={`x${i}`} />;
          const k = dayKey(new Date(year, month, day));
          const count = counts[k] ?? 0;
          return (
            <button
              key={k}
              type="button"
              onClick={() => onSelect(k)}
              className={`relative h-10 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                k === selected ? 'bg-brand-600 text-cream-50' : k === today ? 'bg-sand-100 text-brand-800 border border-sand-300' : 'hover:bg-cream-200 text-ink-700'
              }`}
            >
              {day}
              {count > 0 && <span className={`absolute bottom-1 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rounded-full ${k === selected ? 'bg-cream-50' : 'bg-brand-600'}`} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Schedule meetings, answer invitations and join.
export default function MeetingsTab() {
  const { meetings } = useCalls();
  const [selected, setSelected] = useState(() => dayKey(new Date()));
  const [modal, setModal] = useState(null); // { mode, date }

  const now = useNow();
  const live = meetings.filter((m) => meetingIsOpen(m, now));
  const upcoming = meetings.filter((m) => !m.cancelled && Date.parse(m.starts_at) > now && !live.includes(m)).slice(0, 30);
  const onDay = meetings.filter((m) => dayKey(new Date(m.starts_at)) === selected);

  return (
    <div className="max-w-5xl mx-auto space-y-5 text-xs">
      <div className="flex flex-wrap items-center gap-2 justify-end">
        <button type="button" onClick={() => setModal({ mode: 'now' })} className={`${buttonClass.success} text-xs`}>
          <Video className="w-4 h-4" />{' '}{t("Start a meeting now")}
        </button>
        <button type="button" onClick={() => setModal({ mode: 'schedule', date: selected })} className={`${buttonClass.primary} text-xs`}>
          <CalendarPlus className="w-4 h-4" />{' '}{t("Schedule a meeting")}
        </button>
      </div>

      {live.length > 0 && (
        <Card title={t("Happening now")} icon={<span className="h-2.5 w-2.5 rounded-full bg-sage-500 animate-pulse" />}>
          <ul className="divide-y divide-ink-200 -my-3">
            {live.map((m) => (
              <MeetingRow key={m.id} m={m} />
            ))}
          </ul>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-[20rem_1fr]">
        <Card title={t("Calendar")} icon={<CalendarClock className="w-4 h-4 text-brand-600" />}>
          <MonthCalendar meetings={meetings} selected={selected} onSelect={setSelected} />
          <div className="border-t border-ink-200 pt-3">
            <p className="font-semibold text-ink-900">{dayLabel(selected)}</p>
            {onDay.length ? (
              <ul className="divide-y divide-ink-200">
                {onDay.map((m) => (
                  <MeetingRow key={m.id} m={m} />
                ))}
              </ul>
            ) : (
              <p className="text-ink-500 py-3">{t("No meetings this day.")}</p>
            )}
            <button type="button" onClick={() => setModal({ mode: 'schedule', date: selected })} className={`${buttonClass.secondary} w-full text-xs mt-2`}>
              <CalendarPlus className="w-4 h-4" />{' '}{t("Schedule on this day")}
            </button>
          </div>
        </Card>

        <Card title={t("Upcoming")} icon={<CalendarClock className="w-4 h-4 text-brand-600" />}>
          {upcoming.length ? (
            <ul className="divide-y divide-ink-200 -my-3">
              {upcoming.map((m) => (
                <MeetingRow key={m.id} m={m} showDate />
              ))}
            </ul>
          ) : (
            <p className="text-ink-500 py-6 text-center">{t("No meetings coming up. Schedule one, or start one now.")}</p>
          )}
          <p className="text-[10px] text-ink-400">
            {t("Meetings are free and go straight between your devices, for up to 6 people. Everyone invited gets a pop-up with a Join button when the meeting starts.")}
          </p>
        </Card>
      </div>

      {modal && <ScheduleMeetingModal mode={modal.mode} date={modal.date} onClose={() => setModal(null)} />}
    </div>
  );
}
