import { useState } from 'react';
import { decideLeave } from '../decisions';
import { daysInclusive, formatDate } from '../../lib/dates';
import { useToast } from '../../components/toastContext';
import { EmptyCards, RequestCard, StatusFilter, approveClass, declineClass } from './RequestCard';
import { t } from '../../i18n';

export default function LeavesTab({ data, profile, onPerson }) {
  const showToast = useToast();
  const [filter, setFilter] = useState('Pending');
  const [busyId, setBusyId] = useState(null);
  const { leaveRequests, employeesById } = data;

  const rows = filter === 'all' ? leaveRequests : leaveRequests.filter((l) => l.status === filter);

  // Runs in the database so the leave balance is updated in the same step.
  const decide = async (request, decision) => {
    setBusyId(request.id);
    const error = await decideLeave(request, decision);
    setBusyId(null);
    if (error) return showToast(error.message, 'error');
    showToast(`Leave ${decision.toLowerCase()} for ${request.employee_name}`);
    data.reload('leaveRequests');
    data.reload('employees');
  };

  const counts = { all: leaveRequests.length, Pending: 0, Approved: 0, Declined: 0 };
  leaveRequests.forEach((l) => (counts[l.status] = (counts[l.status] || 0) + 1));

  return (
    <div className="space-y-5">
      <StatusFilter value={filter} onChange={setFilter} counts={counts} />

      {rows.length === 0 ? (
        <EmptyCards>{filter === 'Pending' ? t("No leave requests waiting.") : t("Nothing here.")}</EmptyCards>
      ) : (
        <div className="stagger grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {rows.map((req) => {
            const emp = employeesById.get(String(req.employee_id));
            const type = req.type || 'Annual Leave';
            const days = req.days || daysInclusive(req.start_date, req.end_date);
            const balance = type === 'Sick Leave' ? emp?.leave_sick : type === 'Annual Leave' ? emp?.leave_annual : null;
            const short = balance !== null && balance !== undefined && days > balance && req.status === 'Pending';
            const isOwn = String(req.employee_id) === String(profile.id);
            return (
              <RequestCard
                key={req.id}
                person={emp}
                name={req.employee_name}
                createdAt={req.created_at}
                what={t(type)}
                figure={`${formatDate(req.start_date)} – ${formatDate(req.end_date)}`}
                sub={`${t("{v0} days", { v0: days })}${balance !== null && balance !== undefined ? ` · ${t("{v0} days left", { v0: balance })}` : ''}${short ? ` · ${t("More than they have left")}` : ''}`}
                warn={short}
                note={req.reason}
                status={req.status}
                decidedBy={req.decided_by}
                decidedAt={req.decided_at}
                onPerson={onPerson}
              >
                {req.status === 'Pending' &&
                  (isOwn ? (
                    <span className="text-[11px] text-ink-400">{t("Your own request")}</span>
                  ) : (
                    <>
                      <button disabled={busyId === req.id} onClick={() => decide(req, 'Declined')} className={declineClass}>
                        {t("Decline")}
                      </button>
                      <button disabled={busyId === req.id} onClick={() => decide(req, 'Approved')} className={approveClass}>
                        {t("Approve")}
                      </button>
                    </>
                  ))}
              </RequestCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
