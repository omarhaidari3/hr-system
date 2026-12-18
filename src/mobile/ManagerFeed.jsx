import { useState } from 'react';
import { CalendarCheck, FileCheck2, HandCoins } from 'lucide-react';
import { formatMoney } from '../lib/config';
import { daysInclusive, formatDate, timeAgo } from '../lib/dates';
import { useToast } from '../components/toastContext';
import { Avatar } from '../components/ui';
import { decideLeave, decideMoneyRequest } from '../management/decisions';
import { AllCaughtUp, TeamRow } from './parts';
import { waitingFor } from './waiting';
import { useIsPhone } from './useIsPhone';
import { t } from '../i18n';

const KIND = {
  leave: { icon: CalendarCheck, tone: 'bg-brand-50 text-brand-700' },
  money: { icon: HandCoins, tone: 'bg-sand-200 text-brand-800' },
  letter: { icon: FileCheck2, tone: 'bg-cream-200 text-ink-700' }
};

function RequestCard({ item, person, data, goTo, onPerson }) {
  const showToast = useToast();
  const [busy, setBusy] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const { kind, row } = item;
  const name = row.employee_name || person?.name || t("Someone");
  const { icon: Icon, tone } = KIND[kind];

  let what;
  let detail;
  if (kind === 'leave') {
    const days = row.days || daysInclusive(row.start_date, row.end_date);
    what = t(row.type || row.leave_type || 'Annual Leave');
    detail = `${t("{v0} days", { v0: days })} · ${formatDate(row.start_date)} – ${formatDate(row.end_date)}`;
  } else if (kind === 'money') {
    what = t(row.category);
    detail = Number(row.amount) > 0 ? formatMoney(row.amount) : null;
  } else {
    what = t(row.doc_type);
    detail = row.addressed_to ? t("For {v0}", { v0: row.addressed_to }) : null;
  }
  const note = row.reason || row.details || row.purpose || row.notes;

  const decide = async (status) => {
    setBusy(status);
    const error = kind === 'leave' ? await decideLeave(row, status) : await decideMoneyRequest(row, status);
    if (error) {
      setBusy(null);
      return showToast(error.message, 'error');
    }
    setLeaving(true);
    showToast(status === 'Approved' ? t("Approved for {v0}", { v0: name }) : t("Declined for {v0}", { v0: name }));
    // Let the card slide away, then refresh the lists.
    setTimeout(() => {
      if (kind === 'leave') {
        data.reload('leaveRequests');
        data.reload('employees');
      } else data.reload('generalRequests');
    }, 280);
  };

  return (
    <article className={`bg-white border-y sm:border border-ink-100 sm:rounded-2xl ${leaving ? 'card-leave' : ''}`}>
      <header className="flex items-center gap-3 px-4 pt-3.5">
        <button onClick={() => person && onPerson(person)} className="shrink-0 cursor-pointer">
          <Avatar url={person?.avatar} name={name} className="h-10 w-10 rounded-full text-sm" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink-900 truncate">{name}</p>
          <p className="text-[11px] text-ink-500 truncate">{[person?.job_title || person?.department, timeAgo(row.created_at)].filter(Boolean).join(' · ')}</p>
        </div>
        <span className={`h-8 w-8 rounded-full flex items-center justify-center ${tone}`} title={what}>
          <Icon className="w-4 h-4" strokeWidth={1.9} />
        </span>
      </header>
      <div className="px-4 pt-3 pb-1">
        <p className="text-[15px] font-semibold text-ink-900">{what}</p>
        {detail && <p className="text-sm text-ink-700 tabular-nums">{detail}</p>}
        {note && <p className="mt-1.5 text-sm text-ink-500 line-clamp-3">{note}</p>}
      </div>
      <div className="flex gap-2 px-4 pt-2.5 pb-4">
        {kind === 'letter' ? (
          <button onClick={() => goTo('documents')} className="flex-1 h-10 rounded-xl bg-brand-600 text-white text-sm font-semibold active:scale-[0.97] transition-transform cursor-pointer">
            {t("Review and issue")}
          </button>
        ) : (
          <>
            <button
              onClick={() => decide('Approved')}
              disabled={!!busy}
              className="flex-1 h-10 rounded-xl bg-brand-600 text-white text-sm font-semibold active:scale-[0.97] transition-transform disabled:opacity-60 cursor-pointer"
            >
              {busy === 'Approved' ? t("Saving...") : t("Approve")}
            </button>
            <button
              onClick={() => decide('Declined')}
              disabled={!!busy}
              className="flex-1 h-10 rounded-xl bg-cream-200 text-ink-800 text-sm font-semibold active:scale-[0.97] transition-transform disabled:opacity-60 cursor-pointer"
            >
              {busy === 'Declined' ? t("Saving...") : t("Decline")}
            </button>
          </>
        )}
      </div>
    </article>
  );
}

// The requests feed. With withTeam, the row of team photos goes on top (the home page).
export default function ManagerFeed({ data, role, goTo, onPerson, withTeam = false, children }) {
  const phone = useIsPhone();
  const waiting = waitingFor(data, role);
  const active = data.employees.filter((e) => e.is_activated !== false);
  const logs = new Map(data.attendanceLogs.map((l) => [String(l.employee_id), l]));
  const people = active.map((e) => {
    const log = logs.get(String(e.id));
    return { ...e, lit: Boolean(log?.clock_in && !log?.clock_out) };
  });
  const onShift = people.filter((p) => p.lit).length;

  return (
    // Phones: edge to edge, one card under another. Computers: a grid of cards.
    <div className={phone ? (withTeam ? '-m-4 sm:-m-6 pb-4' : '-mx-4 sm:-mx-6 pb-4') : ''}>
      {withTeam && <TeamRow people={people} onPick={onPerson} litLabel={t("{v0} of {v1} on shift now", { v0: onShift, v1: active.length })} />}

      <div className={phone ? 'sm:p-4 space-y-2.5 sm:space-y-3 pt-2.5 bg-cream-100/60' : 'stagger grid gap-4 md:grid-cols-2 2xl:grid-cols-3 items-start'}>
        {phone && withTeam && waiting.length > 0 && (
          <p className="px-4 sm:px-0 pt-1 text-xs font-semibold text-ink-500">{t("Waiting for you")} · {waiting.length}</p>
        )}
        {waiting.map((item) => (
          <RequestCard key={item.key} item={item} person={data.employeesById.get(String(item.row.employee_id))} data={data} goTo={goTo} onPerson={onPerson} />
        ))}
        {waiting.length === 0 && (phone ? <AllCaughtUp /> : <div className="card md:col-span-2 2xl:col-span-3"><AllCaughtUp /></div>)}
      </div>

      {children && <div className="px-4 sm:px-6 pt-2 space-y-6">{children}</div>}
    </div>
  );
}
