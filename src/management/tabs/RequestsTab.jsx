import { useState } from 'react';
import { Printer, ReceiptText } from 'lucide-react';
import { decideMoneyRequest } from '../decisions';
import { formatMoney, hasReceipt } from '../../lib/config';
import AdvanceReceipt from '../../components/AdvanceReceipt';
import { useToast } from '../../components/toastContext';
import { Modal } from '../../components/ui';
import { EmptyCards, RequestCard, StatusFilter, approveClass, declineClass } from './RequestCard';
import { t } from '../../i18n';

// Salary advances, loans and equipment requests.
export default function RequestsTab({ data, onPerson }) {
  const showToast = useToast();
  const [filter, setFilter] = useState('Pending');
  const [busyId, setBusyId] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const { generalRequests, employeesById } = data;
  const rows = filter === 'all' ? generalRequests : generalRequests.filter((r) => r.status === filter);
  const pendingTotal = generalRequests.filter((r) => r.status === 'Pending').reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);

  const decide = async (req, status) => {
    setBusyId(req.id);
    const error = await decideMoneyRequest(req, status);
    setBusyId(null);
    if (error) return showToast(error.message, 'error');
    showToast(t("{v0} {v1} for {v2}", { v0: req.category, v1: status.toLowerCase(), v2: req.employee_name }));
    data.reload('generalRequests');
  };

  const counts = { all: generalRequests.length, Pending: 0, Approved: 0, Declined: 0 };
  generalRequests.forEach((r) => (counts[r.status] = (counts[r.status] || 0) + 1));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StatusFilter value={filter} onChange={setFilter} counts={counts} />
        {pendingTotal > 0 && (
          <span className="text-xs text-ink-500">
            {t("Waiting for approval:")} <strong className="text-ink-900 tabular-nums">{formatMoney(pendingTotal)}</strong>
          </span>
        )}
      </div>

      {rows.length === 0 ? (
        <EmptyCards>{filter === 'Pending' ? t("No requests waiting.") : t("Nothing here.")}</EmptyCards>
      ) : (
        <div className="stagger grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {rows.map((req) => {
            const emp = employeesById.get(String(req.employee_id));
            return (
              <RequestCard
                key={req.id}
                person={emp}
                name={req.employee_name}
                createdAt={req.created_at}
                what={t(req.category)}
                figure={Number(req.amount) > 0 ? formatMoney(req.amount) : t(req.category)}
                sub={emp?.salary ? t("Monthly salary {v0}", { v0: formatMoney(emp.salary) }) : null}
                note={req.details}
                status={req.status}
                onPerson={onPerson}
              >
                {hasReceipt(req) && (
                  <button onClick={() => setReceipt(req)} className={`${declineClass} inline-flex items-center gap-1.5`}>
                    <ReceiptText className="w-3.5 h-3.5" /> {t("Receipt")}
                  </button>
                )}
                {req.status === 'Pending' && (
                  <>
                    <button disabled={busyId === req.id} onClick={() => decide(req, 'Declined')} className={declineClass}>
                      {t("Decline")}
                    </button>
                    <button disabled={busyId === req.id} onClick={() => decide(req, 'Approved')} className={approveClass}>
                      {t("Approve")}
                    </button>
                  </>
                )}
              </RequestCard>
            );
          })}
        </div>
      )}

      {receipt && (
        <Modal
          title={t("Payment receipt · {v0}", { v0: receipt.employee_name })}
          subtitle={t("Print it, then have the employee sign when they receive the money.")}
          onClose={() => setReceipt(null)}
          size="xl"
          actions={
            <button onClick={() => window.print()} className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-cream-50 border border-brand-800 rounded-md font-semibold flex items-center gap-2 cursor-pointer">
              <Printer className="w-4 h-4" /> {t("Print / Save PDF")}
            </button>
          }
        >
          <AdvanceReceipt req={receipt} employee={employeesById.get(String(receipt.employee_id))} />
        </Modal>
      )}
    </div>
  );
}
