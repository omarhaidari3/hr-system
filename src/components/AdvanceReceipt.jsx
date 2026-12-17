import { COMPANY, currency } from '../lib/config';
import { amountInWords } from '../lib/numberWords';
import { PaperFooter, PaperHeader, PaperSheet, SignOff } from './Paper';

const money = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const receiptNumber = (req) => `${COMPANY.refPrefix ? `${COMPANY.refPrefix}-` : ''}RCPT-${String(req.id).replace(/-/g, '').slice(0, 8).toUpperCase()}`;

// Printable receipt for an approved salary advance or loan, signed by the
// company and, once printed, by the employee who receives the money.
// `req` = general_requests row, `employee` = employees row (optional).
export default function AdvanceReceipt({ req, employee, settings }) {
  const date = new Date(req.decided_at || req.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const kind = /loan/i.test(req.category) ? 'loan' : 'salary advance';

  return (
    <PaperSheet settings={settings} className="text-[13px] space-y-6">
      <PaperHeader
        settings={settings}
        showRegistration
        right={
          <>
            <p className="font-display text-xl text-ink-900">Payment Receipt</p>
            <p className="font-mono text-xs text-ink-600">No. {receiptNumber(req)}</p>
            <p className="text-xs text-ink-600">Date: {date}</p>
          </>
        }
      />

      <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2">
        {[
          ['Paid to', req.employee_name],
          ['Employee code', employee?.emp_code],
          ['Job title', employee?.role],
          ['Department', employee?.department],
          ['Type', req.category]
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-[10.5px] text-ink-500">{k}</dt>
            <dd className={`font-semibold text-ink-900 ${k === 'Employee code' ? 'font-mono text-[12px]' : ''}`}>{v || '--'}</dd>
          </div>
        ))}
      </dl>

      <div className="border-2 border-ink-800 px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] text-ink-600">Amount</p>
          <p className="text-ink-800">
            {amountInWords(req.amount)} {currency()} only
          </p>
        </div>
        <p className="font-mono text-2xl text-ink-900">
          {money(req.amount)} <span className="text-sm">{currency()}</span>
        </p>
      </div>

      {req.details && (
        <div>
          <p className="text-[11px] text-ink-500">Purpose / details</p>
          <p className="whitespace-pre-line">{req.details}</p>
        </div>
      )}

      <p>
        {COMPANY.name} confirms paying the above {kind} to {req.employee_name}. The employee confirms receiving it and agrees that it will be repaid
        from their salary as agreed with Human Resources.
        {req.hr_feedback ? ` Note from HR: ${req.hr_feedback}` : ''}
      </p>

      <SignOff settings={settings} final receiver={req.employee_name} fallbackTitle="Human Resources Department" />
      <PaperFooter settings={settings} />
    </PaperSheet>
  );
}
