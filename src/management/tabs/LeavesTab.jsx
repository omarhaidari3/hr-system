import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { daysInclusive, formatDate } from '../../lib/dates';
import { useToast } from '../../components/toastContext';
import { EmptyRow, StatusBadge, tableClass, theadRowClass } from '../../components/ui';
import { t } from '../../i18n';

export default function LeavesTab({ data, profile }) {
  const showToast = useToast();
  const [filter, setFilter] = useState('Pending');
  const [busyId, setBusyId] = useState(null);
  const { leaveRequests, employeesById } = data;

  const rows = filter === 'all' ? leaveRequests : leaveRequests.filter((l) => l.status === filter);

  // Runs in the database so the leave balance is updated in the same step.
  const decide = async (request, decision) => {
    setBusyId(request.id);
    const { error } = await supabase.rpc('decide_leave_request', { p_request_id: String(request.id), p_decision: decision });
    setBusyId(null);
    if (error) return showToast(error.message, 'error');
    showToast(`Leave ${decision.toLowerCase()} for ${request.employee_name}`);
    data.reload('leaveRequests');
    data.reload('employees');
  };

  return (
    <div className="space-y-4">
      <div className="inline-flex items-center gap-1 bg-cream-200/70 p-1 rounded-xl ring-1 ring-inset ring-cream-300 w-fit text-xs">
        {['Pending', 'Approved', 'Declined', 'all'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${filter === f ? 'bg-white text-ink-900 shadow-sm ring-1 ring-cream-300' : 'text-ink-500 hover:text-ink-800'}`}
          >
            {f === 'all' ? 'All' : f} ({f === 'all' ? leaveRequests.length : leaveRequests.filter((l) => l.status === f).length})
          </button>
        ))}
      </div>

      <div className="card overflow-x-auto text-xs">
        <table className={tableClass}>
          <thead>
            <tr className={theadRowClass}>
              <th className="p-3.5">{t("Employee")}</th>
              <th className="p-3.5">{t("Type")}</th>
              <th className="p-3.5">{t("Dates")}</th>
              <th className="p-3.5">{t("Balance left")}</th>
              <th className="p-3.5">{t("Reason")}</th>
              <th className="p-3.5">{t("Status")}</th>
              <th className="p-3.5 text-end">{t("Decision")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-300">
            {rows.length === 0 ? (
              <EmptyRow colSpan={7}>{filter === 'Pending' ? t("No leave requests waiting. 🎉") : t("Nothing here.")}</EmptyRow>
            ) : (
              rows.map((req) => {
                const emp = employeesById.get(String(req.employee_id));
                const type = req.type || 'Annual Leave';
                const days = req.days || daysInclusive(req.start_date, req.end_date);
                const balance = type === 'Sick Leave' ? emp?.leave_sick : type === 'Annual Leave' ? emp?.leave_annual : null;
                const isOwn = String(req.employee_id) === String(profile.id);
                return (
                  <tr key={req.id} className="hover:bg-cream-50">
                    <td className="p-3.5 font-bold text-ink-900">{req.employee_name}</td>
                    <td className="p-3.5">{t(type)}</td>
                    <td className="p-3.5 whitespace-nowrap">
                      {req.start_date} → {req.end_date}
                      <span className="block text-[10px] text-ink-400">{days}{' '}{t("day(s)")}</span>
                    </td>
                    <td className={`p-3.5 font-mono ${balance !== null && balance !== undefined && days > balance && req.status === 'Pending' ? 'text-danger-600 font-bold' : ''}`}>
                      {balance ?? '—'}
                    </td>
                    <td className="p-3.5 italic text-ink-500 max-w-xs">{req.reason}</td>
                    <td className="p-3.5">
                      <StatusBadge status={req.status} />
                      {req.decided_by && (
                        <span className="block text-[10px] text-ink-400 mt-1">
                          {t("by")}{' '}{req.decided_by}
                          {req.decided_at ? `, ${formatDate(req.decided_at)}` : ''}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-end whitespace-nowrap space-x-2">
                      {req.status === 'Pending' &&
                        (isOwn ? (
                          <span className="text-[10px] text-ink-400">{t("Your own request")}</span>
                        ) : (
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
                        ))}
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
