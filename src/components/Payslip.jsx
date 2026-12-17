import { COMPANY, currency } from '../lib/config';
import { PaperFooter, PaperHeader, PaperSheet, SignOff } from './Paper';
import { periodLabel } from '../lib/workCalendar';

const money = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// The printable payslip. `slip` is a payslips row (or a preview with the same shape).
export default function Payslip({ slip, draft = false, settings }) {
  const lines = Array.isArray(slip.lines) ? slip.lines : [];
  const earnings = lines.filter((l) => l.type === 'earning');
  const deductions = lines.filter((l) => l.type === 'deduction');
  const notes = lines.filter((l) => l.type === 'note');
  const rows = Math.max(earnings.length, deductions.length, 1);
  const issued = slip.created_at ? new Date(slip.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : null;

  return (
    <PaperSheet settings={settings} className="text-[12.5px] space-y-6">
      <PaperHeader
        settings={settings}
        right={
          <>
            <p className="font-display text-xl text-ink-900">Payslip</p>
            <p className="font-mono text-ink-600">{periodLabel(slip.period, 'en-GB')}</p>
            {draft && <span className="inline-block mt-1.5 border border-sand-400 bg-sand-50 text-sand-800 text-[11px] font-semibold px-2 py-0.5 rounded-md">PREVIEW · NOT ISSUED</span>}
          </>
        }
      />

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
          <p className="font-mono text-2xl text-ink-900">{money(slip.net)} <span className="text-sm">{currency()}</span></p>
        </div>
      </div>

      <SignOff settings={settings} final={!draft} />

      <PaperFooter settings={settings}>
        This payslip was produced by the {COMPANY.name} HR system. Please tell HR within 7 days if anything looks wrong.
      </PaperFooter>
    </PaperSheet>
  );
}
