import { Avatar, StatusBadge } from '../../components/ui';
import { formatDate, timeAgo } from '../../lib/dates';
import { t } from '../../i18n';

// Filter pills above a list of requests: Pending, Approved, Declined, All.
export function StatusFilter({ value, onChange, counts }) {
  return (
    <div className="inline-flex items-center gap-1 bg-cream-200/70 p-1 rounded-xl ring-1 ring-inset ring-cream-300 w-fit text-xs">
      {['Pending', 'Approved', 'Declined', 'all'].map((f) => (
        <button
          key={f}
          onClick={() => onChange(f)}
          className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${value === f ? 'bg-white text-ink-900 shadow-sm ring-1 ring-cream-300' : 'text-ink-500 hover:text-ink-800'}`}
        >
          {f === 'all' ? t("All") : t(f)}
          {counts && <span className="ms-1 tabular-nums text-ink-400">{counts[f]}</span>}
        </button>
      ))}
    </div>
  );
}

// One request as a card: who, what, the key figure, their note, and the decision.
export function RequestCard({ person, name, createdAt, what, figure, sub, note, status, decidedBy, decidedAt, children, onPerson, warn }) {
  return (
    <article className="card spotlight flex flex-col p-5 gap-4 transition-transform duration-200 hover:-translate-y-px">
      <header className="flex items-center gap-3">
        <button onClick={() => person && onPerson?.(person)} className="shrink-0 cursor-pointer" aria-label={name}>
          <Avatar url={person?.avatar} name={name} className="h-10 w-10 rounded-full text-sm" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink-900 truncate">{name}</p>
          <p className="text-[11px] text-ink-500 truncate">{[person?.department && t(person.department), timeAgo(createdAt)].filter(Boolean).join(' · ')}</p>
        </div>
        <StatusBadge status={status} />
      </header>

      <div className="space-y-1">
        <p className="text-xs font-semibold text-ink-500">{what}</p>
        <p className="text-xl font-semibold text-ink-900 tabular-nums leading-snug">{figure}</p>
        {sub && <p className={`text-xs ${warn ? 'text-danger-700 font-semibold' : 'text-ink-500'}`}>{sub}</p>}
        {note && <p className="pt-1 text-sm text-ink-600 line-clamp-3">“{note}”</p>}
      </div>

      {(children || decidedBy) && (
        <footer className="mt-auto pt-3 border-t border-ink-100 flex items-center justify-between gap-2">
          <span className="text-[11px] text-ink-400 truncate">
            {decidedBy ? `${t("by")} ${decidedBy}${decidedAt ? `, ${formatDate(decidedAt)}` : ''}` : ''}
          </span>
          <div className="flex items-center gap-2 shrink-0">{children}</div>
        </footer>
      )}
    </article>
  );
}

export const approveClass = 'px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 transition active:scale-[0.97] cursor-pointer disabled:opacity-60';
export const declineClass = 'px-3.5 py-2 rounded-lg text-xs font-semibold text-ink-700 bg-cream-200 hover:bg-cream-300 transition active:scale-[0.97] cursor-pointer disabled:opacity-60';

export function EmptyCards({ children }) {
  return <div className="card px-6 py-14 text-center text-sm text-ink-500">{children}</div>;
}
