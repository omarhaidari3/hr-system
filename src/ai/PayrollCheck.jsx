import { AlertOctagon, AlertTriangle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import { periodLabel } from '../lib/workCalendar';
import { t } from '../i18n';

const SEVERITY = {
  high: { icon: AlertOctagon, label: t("Fix before issuing"), className: 'border-brand-300 bg-brand-50/70 text-brand-800' },
  medium: { icon: AlertTriangle, label: t("Check"), className: 'border-sand-300 bg-sand-50 text-sand-800' },
  low: { icon: Info, label: t("Tidy up"), className: 'border-ink-200 bg-cream-100 text-ink-600' }
};
const ORDER = { high: 0, medium: 1, low: 2 };

// Shows the AI's review of a month's payroll.
export default function PayrollCheck({ state, onClose }) {
  if (!state) return null;
  const { busy, error, result, period } = state;
  const issues = [...(result?.issues || [])].sort((a, b) => (ORDER[a.severity] ?? 3) - (ORDER[b.severity] ?? 3));

  return (
    <div className="card p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <p className="font-display font-semibold text-ink-900 flex items-center gap-2">
          <Sparkles className={`w-4 h-4 text-brand-600 ${busy ? 'animate-pulse' : ''}`} />
          {t("AI check ·")}{' '}{periodLabel(period)}
        </p>
        {!busy && (
          <button onClick={onClose} aria-label={t("Close the AI check")} className="text-ink-400 hover:text-ink-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      {busy && <p className="text-xs text-ink-500">{t("Reviewing pay, IBANs, contracts, visas and changes from last month… (about 20 seconds)")}</p>}
      {error && <p className="text-xs text-brand-700 bg-brand-50 border border-brand-200 rounded-md px-3 py-2">{error}</p>}
      {result && (
        <>
          <p className="text-xs text-ink-700 flex gap-2">
            {issues.length === 0 && <CheckCircle2 className="w-4 h-4 text-sage-600 shrink-0" />}
            {result.summary}
          </p>
          {issues.length > 0 && (
            <ul className="space-y-2">
              {issues.map((issue, i) => {
                const s = SEVERITY[issue.severity] || SEVERITY.low;
                const Icon = s.icon;
                return (
                  <li key={i} className={`border rounded-md px-3 py-2 text-xs flex gap-2.5 ${s.className}`}>
                    <Icon className="w-4 h-4 shrink-0 mt-px" />
                    <div className="min-w-0">
                      <p className="font-semibold">
                        {issue.employee && <span>{issue.employee} · </span>}
                        {issue.title}
                        <span className="ms-2 text-[10px] font-normal opacity-75">{s.label}</span>
                      </p>
                      <p className="text-ink-700 mt-0.5">{issue.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="text-[10px] text-ink-400">{t("AI can miss things or be wrong. It only advises; nothing was changed.")}</p>
        </>
      )}
    </div>
  );
}
