import { COMPANY, CURRENCY } from '../lib/config';
import { periodLabel } from '../lib/workCalendar';

const money = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// The printable payslip. `slip` is a payslips row (or a preview with the same shape).
export default function Payslip({ slip, draft = false }) {
  const lines = Array.isArray(slip.lines) ? slip.lines : [];
  const earnings = lines.filter((l) => l.type === 'earning');
  const deductions = lines.filter((l) => l.type === 'deduction');
  const notes = lines.filter((l) => l.type === 'note');
  const rows = Math.max(earnings.length, deductions.length, 1);
  const issued = slip.created_at ? new Date(slip.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : null;

  return (
    <div dir="ltr" lang="en" className="print-area relative p-7 sm:p-10 bg-white border border-ink-200 rounded-md text-ink-800 text-[12.5px] leading-relaxed space-y-6">
      <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-brand-700" style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }} />
      <header className="flex flex-wrap justify-between items-start gap-4 border-b-2 border-ink-800 pb-4">
        <div className="flex items-center gap-3">
          {COMPANY.logo_url && <img src={COMPANY.logo_url} alt="" className="h-12 w-12 object-contain shrink-0" />}
          <div>
            <h2 className="font-display text-2xl font-semibold text-brand-800">{COMPANY.name}</h2>
            <p className="text-[11px] text-ink-500">{COMPANY.address}</p>
          </div>
        </div>
        <div className="text-end">
          <p className="font-display text-xl text-ink-900">Payslip</p>
          <p className="font-mono text-ink-600">{periodLabel(slip.period, 'en-GB')}</p>
          {draft && <span className="inline-block mt-1.5 -rotate-3 border-2 border-sand-500 text-sand-700 font-mono text-[11px] px-2 py-0.5 rounded-sm">PREVIEW · NOT ISSUED</span>}
        </div>
      </header>

      <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2">
        {[
          ['Employee', slip.employee_name],
          ['Employee code', slip.emp_code],
          ['Job title', slip.job_title],
          ['Department', slip.department],
          ['Working days', slip.working_days ?? '--'],
          ['Bank IBAN', slip.iban || 'Not on file']
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-[10.5px] text-ink-500">{k}</dt>
            <dd className={`font-semibold text-ink-900 ${k === 'Bank IBAN' || k === 'Employee code' ? 'font-mono text-[12px]' : ''}`}>{v || '--'}</dd>
          </div>
        ))}
      </dl>

      <table className="w-full border-collapse">
        <thead>
          <tr className="border-y-2 border-ink-800 text-start text-[11px]">
            <th className="py-2 pe-2 font-semibold">Earnings</th>
            <th className="py-2 pe-4 font-semibold text-end">Amount</th>
            <th className="py-2 ps-4 pe-2 font-semibold border-s border-ink-300">Deductions</th>
            <th className="py-2 font-semibold text-end">Amount</th>
          </tr>
        </thead>
        <tbody className="font-mono text-[12px]">
          {Array.from({ length: rows }).map((_, i) => (
            <tr key={i} className="border-b border-ink-200 align-top">
              <td className="py-1.5 pe-2 font-sans">{earnings[i]?.label || ''}</td>
              <td className="py-1.5 pe-4 text-end">{earnings[i] ? money(earnings[i].amount) : ''}</td>
              <td className="py-1.5 ps-4 pe-2 font-sans border-s border-ink-300">{deductions[i]?.label || (i === 0 ? <span className="text-ink-400">None</span> : '')}</td>
              <td className="py-1.5 text-end">{deductions[i] ? money(deductions[i].amount) : ''}</td>
            </tr>
          ))}
          <tr className="border-b-2 border-ink-800 font-semibold">
            <td className="py-2 pe-2 font-sans">Total earnings</td>
            <td className="py-2 pe-4 text-end">{money(slip.gross)}</td>
            <td className="py-2 ps-4 pe-2 font-sans border-s border-ink-300">Total deductions</td>
            <td className="py-2 text-end">{money(slip.deductions)}</td>
          </tr>
        </tbody>
      </table>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="text-[11px] text-ink-500 space-y-0.5">
          {notes.map((n) => (
            <p key={n.label}>{n.label}</p>
          ))}
          <p>Daily rate for deductions: (basic + allowances) ÷ 30.</p>
          {issued && <p>Issued on {issued}.</p>}
        </div>
        <div className="border-2 border-ink-800 px-5 py-3 text-end">
          <p className="text-[11px] text-ink-600">Net pay</p>
          <p className="font-mono text-2xl text-ink-900">{money(slip.net)} <span className="text-sm">{CURRENCY}</span></p>
        </div>
      </div>

      <p className="text-[10.5px] text-ink-400 border-t border-ink-200 pt-3">
        This payslip was produced by the {COMPANY.name} HR system. Please tell HR within 7 days if anything looks wrong.
      </p>
    </div>
  );
}
