import { useEffect, useMemo, useState } from 'react';
import { Phone, PhoneIncoming, PhoneMissed, PhoneOutgoing, Search, Video } from 'lucide-react';
import { isMissedForMe, useCalls } from './callContext';
import { Card, inputClass } from '../components/ui';
import { t } from '../i18n';

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || '?';

function when(iso) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return time;
  if (d.toDateString() === yesterday.toDateString()) return t("Yesterday {v0}", { v0: time });
  return `${d.toLocaleDateString([], { day: 'numeric', month: 'short' })} ${time}`;
}

function duration(row) {
  if (!row.answered_at || !row.ended_at) return t("Answered");
  const s = Math.max(0, Math.round((Date.parse(row.ended_at) - Date.parse(row.answered_at)) / 1000));
  return s < 60 ? t("{v0} sec", { v0: s }) : t("{v0} min {v1} sec", { v0: Math.floor(s / 60), v1: s % 60 });
}

function describe(row, me) {
  const outgoing = row.caller_id === me;
  if (isMissedForMe(row, me)) return { text: row.status === 'busy' ? t("Missed (you were on a call)") : t("Missed call"), missed: true };
  if (row.status === 'answered' || row.status === 'ended') return { text: duration(row) };
  const labels = outgoing
    ? { declined: t("Declined"), missed: t("No answer"), cancelled: t("Cancelled"), busy: t("Busy"), failed: t("Couldn't connect"), ringing: t("No answer") }
    : { declined: t("You declined"), failed: t("Couldn't connect") };
  return { text: labels[row.status] ?? row.status };
}

function CallButtons({ person, onCall, disabled }) {
  return (
    <div className="flex gap-1.5 shrink-0">
      <button
        type="button"
        disabled={disabled}
        onClick={() => onCall(person.id, 'audio')}
        title={t("Voice call {v0}", { v0: person.name })}
        aria-label={t("Voice call {v0}", { v0: person.name })}
        className="h-9 w-9 rounded-full border border-sage-300 text-sage-700 bg-sage-50 hover:bg-sage-100 flex items-center justify-center cursor-pointer disabled:opacity-40"
      >
        <Phone className="w-4 h-4" />
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onCall(person.id, 'video')}
        title={t("Video call {v0}", { v0: person.name })}
        aria-label={t("Video call {v0}", { v0: person.name })}
        className="h-9 w-9 rounded-full border border-ink-300 text-ink-700 bg-cream-50 hover:bg-cream-200 flex items-center justify-center cursor-pointer disabled:opacity-40"
      >
        <Video className="w-4 h-4" />
      </button>
    </div>
  );
}

function PersonBadge({ name, isOnline }) {
  return (
    <div className="relative shrink-0">
      <div className="h-10 w-10 rounded-full bg-sand-200 text-brand-800 border border-sand-400/60 font-display font-semibold text-sm flex items-center justify-center">{initials(name)}</div>
      {isOnline && <span className="absolute -bottom-0.5 -end-0.5 h-3.5 w-3.5 rounded-full bg-sage-500 border-2 border-cream-50" title={t("Online")} />}
    </div>
  );
}

// Call any colleague, and see recent and missed calls.
export default function CallsTab() {
  const { me, directory, online, history, startCall, missed, markSeen, busy } = useCalls();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (missed > 0) markSeen();
  }, [missed, markSeen]);

  const byId = useMemo(() => new Map(directory.map((p) => [p.id, p])), [directory]);
  const people = useMemo(() => {
    const q = query.trim().toLowerCase();
    return directory
      .filter((p) => p.id !== me)
      .filter((p) => !q || [p.name, p.job_title, p.department].some((v) => v?.toLowerCase().includes(q)))
      .sort((a, b) => Number(online.has(b.id)) - Number(online.has(a.id)) || a.name.localeCompare(b.name));
  }, [directory, me, query, online]);
  const onlineCount = directory.filter((p) => p.id !== me && online.has(p.id)).length;

  return (
    <div className="max-w-5xl mx-auto grid gap-5 lg:grid-cols-[1.25fr_1fr] text-xs">
      <Card
        title={t("Call a colleague")}
        icon={<Phone className="w-4 h-4 text-brand-600" />}
        right={<span className="text-[11px] text-ink-500 flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-sage-500" />{onlineCount}{' '}{t("online")}</span>}
      >
        <div className="relative">
          <Search className="w-4 h-4 text-ink-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search by name, job or department")} className={`${inputClass} ps-9`} />
        </div>
        <ul className="divide-y divide-ink-200 -mx-1 max-h-[60vh] overflow-y-auto">
          {people.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-1 py-2.5">
              <PersonBadge name={p.name} isOnline={online.has(p.id)} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink-900 truncate">{p.name}</p>
                <p className="text-[11px] text-ink-500 truncate">{[p.job_title, p.department].filter(Boolean).join(' · ') || ' '}</p>
              </div>
              <CallButtons person={p} onCall={startCall} disabled={busy} />
            </li>
          ))}
          {people.length === 0 && <li className="py-10 text-center text-ink-400">{directory.length ? t("Nobody matches that search.") : t("Loading your colleagues…")}</li>}
        </ul>
        <p className="text-[10px] text-ink-400">{t("Calls are free and go straight between your devices. A green dot means the person has the app open right now.")}</p>
      </Card>

      <Card title={t("Recent calls")} icon={<PhoneIncoming className="w-4 h-4 text-brand-600" />}>
        <ul className="divide-y divide-ink-200 -mx-1 max-h-[66vh] overflow-y-auto">
          {history.map((row) => {
            const outgoing = row.caller_id === me;
            const otherId = outgoing ? row.callee_id : row.caller_id;
            const other = byId.get(otherId) ?? { id: otherId, name: t("Former colleague") };
            const { text, missed: isMissed } = describe(row, me);
            const Icon = isMissed ? PhoneMissed : outgoing ? PhoneOutgoing : PhoneIncoming;
            return (
              <li key={row.id} className="flex items-center gap-3 px-1 py-2.5">
                <Icon className={`w-4 h-4 shrink-0 ${isMissed ? 'text-brand-600' : 'text-ink-400'}`} />
                <div className="min-w-0 flex-1">
                  <p className={`font-semibold truncate ${isMissed ? 'text-brand-700' : 'text-ink-900'}`}>{other.name}</p>
                  <p className="text-[11px] text-ink-500 truncate">
                    {row.kind === 'video' ? t("Video") : t("Voice")} · {text} · {when(row.created_at)}
                  </p>
                </div>
                {byId.has(otherId) && <CallButtons person={other} onCall={startCall} disabled={busy} />}
              </li>
            );
          })}
          {history.length === 0 && <li className="py-10 text-center text-ink-400">{t("No calls yet.")}</li>}
        </ul>
      </Card>
    </div>
  );
}
