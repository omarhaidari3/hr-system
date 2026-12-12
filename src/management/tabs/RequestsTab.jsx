import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { formatMoney } from '../../lib/config';
import { formatDate } from '../../lib/dates';
import { useToast } from '../../components/toastContext';
import { EmptyRow, StatusBadge, tableClass, theadRowClass } from '../../components/ui';
import { notifyEmployee } from '../useManagementData';
import { t } from '../../i18n';

// Salary advances, loans and equipment requests.
export default function RequestsTab({ data }) {
  const showToast = useToast();
  const [filter, setFilter] = useState('Pending');
  const [busyId, setBusyId] = useState(null);
  const { generalRequests, employeesById } = data;
  const rows = filter === 'all' ? generalRequests : generalRequests.filter((r) => r.status === filter);
  const pendingTotal = generalRequests.filter((r) => r.status === 'Pending').reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);

  const decide = async (req, status) => {
    setBusyId(req.id);
    const { error } = await supabase.from('general_requests').update({ status }).eq('id', req.id).eq('status', 'Pending');
    if (error) {
      setBusyId(null);
      return showToast(error.message, 'error');
    }
    await notifyEmployee(
      req.employee_id,
      `${req.category} ${status.toLowerCase()}`,
      `Your ${req.category.toLowerCase()} request for ${formatMoney(req.amount)} was ${status.toLowerCase()}.`
    );
    setBusyId(null);
    showToast(t("{v0} {v1} for {v2}", { v0: req.category, v1: status.toLowerCase(), v2: req.employee_name }));
    data.reload('generalRequests');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 bg-cream-200/70 p-1 rounded-xl ring-1 ring-inset ring-cream-300 text-xs">
          {['Pending', 'Approved', 'Declined', 'all'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${filter === f ? 'bg-white text-ink-900 shadow-sm ring-1 ring-cream-300' : 'text-ink-500 hover:text-ink-800'}`}
            >
              {f === 'all' ? 'All' : f}
            </button>
          ))}
        </div>
        <span className="text-xs text-ink-500">
          {t("Waiting for approval:")}{' '}<strong className="text-ink-900 font-mono">{formatMoney(pendingTotal)}</strong>
        </span>
      </div>

      <div className="card overflow-x-auto text-xs">
        <table className={tableClass}>
          <thead>
            <tr className={theadRowClass}>
              <th className="p-3.5">{t("Employee")}</th>
              <th className="p-3.5">{t("Type")}</th>
              <th className="p-3.5">{t("Amount")}</th>
              <th className="p-3.5">{t("Monthly salary")}</th>
              <th className="p-3.5">{t("Details")}</th>
              <th className="p-3.5">{t("Status")}</th>
              <th className="p-3.5 text-end">{t("Decision")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-300">
            {rows.length === 0 ? (
              <EmptyRow colSpan={7}>{filter === 'Pending' ? t("No requests waiting. 🎉") : t("Nothing here.")}</EmptyRow>
            ) : (
              rows.map((req) => {
                const emp = employeesById.get(String(req.employee_id));
                return (
                  <tr key={req.id} className="hover:bg-cream-50">
                    <td className="p-3.5">
                      <span className="font-bold text-ink-900 block">{req.employee_name}</span>
                      <span className="text-[10px] text-ink-400">{formatDate(req.created_at)}</span>
                    </td>
                    <td className="p-3.5">{t(req.category)}</td>
                    <td className="p-3.5 font-mono font-bold text-ink-900">{formatMoney(req.amount)}</td>
                    <td className="p-3.5 font-mono">{emp ? formatMoney(emp.salary) : '—'}</td>
                    <td className="p-3.5 text-ink-500 max-w-xs">{req.details}</td>
                    <td className="p-3.5">
                      <StatusBadge status={req.status} />
                    </td>
                    <td className="p-3.5 text-end whitespace-nowrap space-x-2">
                      {req.status === 'Pending' && (
                        <>
                          <button
                            disabled={busyId === req.id}
                            onClick={() => decide(req, 'Approved')}
                            className="px-3 py-1.5 rounded-lg font-semibold text-white bg-sage-600 hover:bg-sage-700 shadow-sm transition cursor-pointer disabled:opacity-60"
                          >
                            {t("Approve")}
                          </button>
                          <button
                            disabled={busyId === req.id}
                            onClick={() => decide(req, 'Declined')}
                            className="px-3 py-1.5 rounded-lg font-semibold text-brand-700 bg-white border border-brand-200 hover:bg-brand-50 transition cursor-pointer disabled:opacity-60"
                          >
                            {t("Decline")}
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
