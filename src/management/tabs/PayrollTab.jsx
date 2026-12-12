import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, FileCheck2, Landmark, Plus, Printer, Sparkles, Trash2, Wallet } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { CURRENCY, can } from '../../lib/config';
import { getLocalDateString } from '../../lib/dates';
import { useWorkCalendar } from '../../lib/useWorkCalendar';
import { currentPeriod, monthRange, periodLabel, shiftPeriod } from '../../lib/workCalendar';
import { ADJUSTMENT_KINDS, computePayslip, gratuity, serviceLabel } from '../../lib/payroll';
import { useToast } from '../../components/toastContext';
import { Field, Modal, ModalFooter, TableCard, inputClass, tableClass, theadRowClass } from '../../components/ui';
import { buttonClass } from '../../components/styles';
import Payslip from '../../components/Payslip';
import { notifyEmployee } from '../useManagementData';
import { callAI } from '../../lib/ai';
import PayrollCheck from '../../ai/PayrollCheck';
import { useAiEnabled } from '../../ai/useAiEnabled';

const money = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const isMissingTable = (error) => error && (error.code === '42P01' || error.code === 'PGRST205' || /does not exist|schema cache/i.test(error.message));

// Bonus, overtime, extra allowance or deduction for one person in one month.
function AdjustmentModal({ employees, period, initialEmployee, onClose, onSaved }) {
  const showToast = useToast();
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    setBusy(true);
    const { data: me } = await supabase.auth.getUser();
    const { error } = await supabase.from('payroll_adjustments').insert([
      {
        employee_id: fd.get('employee_id'),
        period,
        kind: fd.get('kind'),
        amount: parseFloat(fd.get('amount')) || 0,
        note: fd.get('note').trim() || null,
        created_by: me?.user?.email || null
      }
    ]);
    setBusy(false);
    if (error) return showToast(error.message, 'error');
    showToast('Added to this month’s payroll');
    onSaved();
    onClose();
  };

  return (
    <Modal title="Bonus or deduction" subtitle={`For ${periodLabel(period)} only.`} onClose={onClose} size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Employee">
          <select name="employee_id" required defaultValue={initialEmployee ? String(initialEmployee.id) : ''} className={inputClass}>
            <option value="" disabled>
              Choose a person
            </option>
            {employees.map((e) => (
              <option key={e.id} value={String(e.id)}>
                {e.name} ({e.emp_code})
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <select name="kind" className={inputClass}>
              {Object.entries(ADJUSTMENT_KINDS).map(([value, k]) => (
                <option key={value} value={value}>
                  {k.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label={`Amount (${CURRENCY})`}>
            <input name="amount" required type="number" min="0.01" step="any" className={`${inputClass} font-mono`} />
          </Field>
        </div>
        <Field label="Note" hint="Printed on the payslip, e.g. “Q4 target” or “Laptop damage”.">
          <input name="note" maxLength={60} className={inputClass} />
        </Field>
        <ModalFooter onCancel={onClose} submitLabel="Add" busy={busy} />
      </form>
    </Modal>
  );
}

export default function PayrollTab({ data, role }) {
  const showToast = useToast();
  const calendar = useWorkCalendar();
  const canRun = can(role, 'manageEmployees');
  const [period, setPeriod] = useState(currentPeriod);
  const [adjustments, setAdjustments] = useState([]);
  const [payslips, setPayslips] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [missing, setMissing] = useState(false);
  const [deductAbsences, setDeductAbsences] = useState(false);
  const [adjusting, setAdjusting] = useState(null); // null | {} | employee
  const [viewing, setViewing] = useState(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState('month'); // 'month' | 'gratuity'
  const aiOn = useAiEnabled();
  const [aiCheck, setAiCheck] = useState(null); // { period, busy, error, result }

  const fetchMonth = useCallback(
    (p) => {
      const { start, end } = monthRange(p);
      return Promise.all([
        supabase.from('payroll_adjustments').select('*').eq('period', p).order('created_at'),
        supabase.from('payslips').select('*').eq('period', p),
        supabase.from('attendance_logs').select('employee_id, work_date, clock_in').gte('work_date', start).lte('work_date', end)
      ]);
    },
    []
  );

  const apply = useCallback(([adj, slips, att]) => {
    setMissing(isMissingTable(adj.error) || isMissingTable(slips.error));
    setAdjustments(adj.data || []);
    setPayslips(slips.data || []);
    setAttendance(att.data || []);
  }, []);

  const reload = useCallback(() => fetchMonth(period).then(apply), [fetchMonth, period, apply]);

  useEffect(() => {
    let alive = true;
    fetchMonth(period).then((res) => alive && apply(res));
    return () => {
      alive = false;
    };
  }, [fetchMonth, period, apply]);

  const { start, end } = monthRange(period);
  const staff = useMemo(
    () =>
      data.employees
        .filter((e) => e.is_activated !== false || payslips.some((p) => p.employee_id === String(e.id)))
        .filter((e) => (!e.contract_start || e.contract_start <= end) && (!e.contract_end || e.contract_end >= start))
        .sort((a, b) => (a.name || '').localeCompare(b.name || '')),
    [data.employees, payslips, start, end]
  );

  const rows = useMemo(
    () =>
      staff.map((emp) => ({
        emp,
        calc: computePayslip(emp, {
          period,
          adjustments,
          leaveRequests: data.leaveRequests,
          attendance,
          weekend: calendar.weekend,
          holidaySet: calendar.holidaySet,
          deductAbsences
        }),
        saved: payslips.find((p) => p.employee_id === String(emp.id))
      })),
    [staff, period, adjustments, data.leaveRequests, attendance, calendar.weekend, calendar.holidaySet, deductAbsences, payslips]
  );

  const totals = rows.reduce(
    (t, { calc }) => ({ gross: t.gross + calc.gross, deductions: t.deductions + calc.deductions, net: t.net + calc.net, additions: t.additions + calc.additions }),
    { gross: 0, deductions: 0, net: 0, additions: 0 }
  );
  const issued = payslips.length > 0;
  const changedSinceIssue = rows.some(({ calc, saved }) => saved && Math.abs(Number(saved.net) - calc.net) > 0.009);
  const isFuture = start > getLocalDateString();

  // An issued payslip that still matches is shown as issued; otherwise a preview of the new numbers.
  const openSlip = (saved, calc) => {
    const same = saved && Math.abs(Number(saved.net) - calc.net) <= 0.009;
    setViewing({ slip: same ? saved : calc, draft: !same });
  };

  const removeAdjustment = async (a) => {
    const { error } = await supabase.from('payroll_adjustments').delete().eq('id', a.id);
    if (error) return showToast(error.message, 'error');
    reload();
  };

  const issuePayslips = async () => {
    setBusy(true);
    const { data: me } = await supabase.auth.getUser();
    const toSave = rows.filter(({ calc }) => calc.gross > 0).map(({ calc }) => ({ ...calc, created_by: me?.user?.email || null, created_at: new Date().toISOString() }));
    const { error } = await supabase.from('payslips').upsert(toSave, { onConflict: 'employee_id,period' });
    if (error) {
      setBusy(false);
      return showToast(error.message, 'error');
    }
    await Promise.all(toSave.map((s) => notifyEmployee(s.employee_id, `Payslip for ${periodLabel(period)}`, `Your payslip is ready. Net pay: ${money(s.net)} ${CURRENCY}. Open “My payslips” to view or print it.`)));
    setBusy(false);
    setConfirmClose(false);
    showToast(`${toSave.length} payslips issued. Each person has been notified.`);
    reload();
  };

  // Salary transfer list (name, code, IBAN, net) for the bank.
  // The AI reviews the draft numbers plus contracts, IBANs and expiries.
  const runAiCheck = async () => {
    const checking = period;
    setAiCheck({ period: checking, busy: true });
    const draft = rows.map(({ emp, calc, saved }) => ({
      employee: emp.name,
      emp_code: emp.emp_code,
      employee_id: String(emp.id),
      iban: emp.iban || '',
      basic: calc.basic,
      allowances: calc.allowances,
      additions: calc.additions,
      deductions: calc.deductions,
      gross: calc.gross,
      net: calc.net,
      working_days: calc.working_days,
      unpaid_days: calc.unpaid_days,
      absent_days: calc.absent_days,
      absences_deducted: deductAbsences,
      lines: calc.lines,
      already_issued_net: saved ? Number(saved.net) : null
    }));
    try {
      const result = await callAI('check', { period: checking, rows: draft });
      setAiCheck((s) => (s?.period === checking ? { period: checking, result } : s));
    } catch (err) {
      setAiCheck((s) => (s?.period === checking ? { period: checking, error: err.message } : s));
    }
  };

  const exportCsv = () => {
    const header = ['Employee code', 'Name', 'IBAN', `Net pay (${CURRENCY})`];
    const body = rows.filter(({ calc }) => calc.net > 0).map(({ emp, calc }) => [emp.emp_code, emp.name, emp.iban || '', calc.net.toFixed(2)]);
    const csv = [header, ...body].map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `salary-transfer-${period}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  };

  const absentTotal = rows.reduce((s, r) => s + r.calc.absent_days, 0);
  const gratuityRows = data.employees
    .filter((e) => e.is_activated !== false)
    .map((e) => ({ e, g: gratuity(e) }))
    .sort((a, b) => (b.g?.amount || 0) - (a.g?.amount || 0));
  const liability = gratuityRows.reduce((s, r) => s + (r.g?.amount || 0), 0);

  return (
    <div className="space-y-6 text-xs">
      {missing && (
        <div className="card border-l-4 !border-l-sand-500 p-4 space-y-1">
          <p className="font-semibold text-ink-900">One more step before payroll can be saved</p>
          <p className="text-ink-600">
            Run the database update <span className="font-mono">supabase/migrations/20261213000000_contracts_payroll.sql</span> in Supabase (SQL Editor → paste → Run). Until then you can preview the numbers, but not save bonuses or issue payslips.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-stretch border border-ink-300 rounded-md overflow-hidden bg-cream-50 divide-x divide-ink-300">
          {[
            ['month', 'Monthly payroll'],
            ['gratuity', 'End of service']
          ].map(([id, label]) => (
            <button key={id} onClick={() => setView(id)} className={`px-3 py-1.5 font-semibold cursor-pointer transition-colors ${view === id ? 'bg-ink-800 text-cream-50' : 'text-ink-600 hover:bg-cream-200'}`}>
              {label}
            </button>
          ))}
        </div>
        {view === 'month' && (
          <div className="flex items-center gap-1.5">
            <button onClick={() => setPeriod(shiftPeriod(period, -1))} aria-label="Previous month" className="p-2 rounded-md hover:bg-cream-200 cursor-pointer">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h3 className="font-display text-xl font-semibold text-ink-900 min-w-44 text-center">{periodLabel(period)}</h3>
            <button onClick={() => setPeriod(shiftPeriod(period, 1))} aria-label="Next month" className="p-2 rounded-md hover:bg-cream-200 cursor-pointer">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {view === 'month' ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ['People paid', rows.filter((r) => r.calc.gross > 0).length, 'border-l-ink-400'],
              ['Total earnings', money(totals.gross), 'border-l-sage-600'],
              ['Total deductions', money(totals.deductions), 'border-l-brand-600'],
              ['Net to pay', money(totals.net), 'border-l-sand-400']
            ].map(([label, value, bar]) => (
              <div key={label} className={`card border-l-4 ${bar} p-4`}>
                <p className="font-semibold text-ink-600">{label}</p>
                <p className="font-mono text-xl text-ink-900 mt-1 whitespace-nowrap">
                  {value}
                  {label !== 'People paid' && <span className="ml-1 text-[11px] font-sans font-semibold text-ink-500">{CURRENCY}</span>}
                </p>
              </div>
            ))}
          </div>

          <div className="card p-4 flex flex-wrap items-center gap-x-6 gap-y-3">
            <span className={`stamp ${issued ? (changedSinceIssue ? 'bg-sand-50 text-sand-800 border-sand-400' : 'bg-sage-50 text-sage-800 border-sage-500') : 'bg-cream-100 text-ink-600 border-ink-300'}`}>
              {issued ? (changedSinceIssue ? 'Issued · changed since' : 'Payslips issued') : 'Draft'}
            </span>
            <label className="flex items-center gap-2 cursor-pointer text-ink-700">
              <input type="checkbox" checked={deductAbsences} onChange={(e) => setDeductAbsences(e.target.checked)} className="h-4 w-4 accent-brand-600" />
              Deduct working days with no clock-in
              <span className="text-ink-500">({absentTotal} day{absentTotal === 1 ? '' : 's'} this month)</span>
            </label>
            <div className="flex flex-wrap gap-2 ml-auto">
              {canRun && (
                <button onClick={() => setAdjusting({})} disabled={missing} className={`${buttonClass.secondary} text-xs`}>
                  <Plus className="w-4 h-4" /> Bonus / deduction
                </button>
              )}
              {aiOn && (
                <button onClick={runAiCheck} disabled={missing || rows.length === 0 || aiCheck?.busy} className={`${buttonClass.secondary} text-xs`}>
                  <Sparkles className="w-4 h-4" /> AI check
                </button>
              )}
              <button onClick={exportCsv} className={`${buttonClass.secondary} text-xs`}>
                <Download className="w-4 h-4" /> Bank transfer list
              </button>
              {canRun && (
                <button onClick={() => setConfirmClose(true)} disabled={missing || isFuture || rows.length === 0} className={`${buttonClass.primary} text-xs`}>
                  <FileCheck2 className="w-4 h-4" /> {issued ? 'Re-issue payslips' : 'Issue payslips'}
                </button>
              )}
            </div>
          </div>

          {aiCheck?.period === period && <PayrollCheck state={aiCheck} onClose={() => setAiCheck(null)} />}

          <TableCard>
            <table className={tableClass}>
              <thead>
                <tr className={theadRowClass}>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3 text-right">Basic</th>
                  <th className="px-4 py-3 text-right">Allowances</th>
                  <th className="px-4 py-3 text-right">Bonus / overtime</th>
                  <th className="px-4 py-3 text-right">Deductions</th>
                  <th className="px-4 py-3 text-right">Net pay</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-200">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-ink-500">
                      Nobody was employed in {periodLabel(period)}.
                    </td>
                  </tr>
                ) : (
                  rows.map(({ emp, calc, saved }) => {
                    const notes = [calc.unpaid_days ? `${calc.unpaid_days} unpaid leave` : null, calc.absent_days && deductAbsences ? `${calc.absent_days} absent` : null, calc.basic < Number(emp.salary || 0) ? 'part month' : null].filter(Boolean);
                    return (
                      <tr key={emp.id} className="hover:bg-cream-100/70">
                        <td className="px-4 py-3">
                          <button onClick={() => openSlip(saved, calc)} className="text-left cursor-pointer group">
                            <span className="block font-semibold text-ink-900 group-hover:underline">{emp.name}</span>
                            <span className="block text-[11px] text-ink-500">
                              <span className="font-mono">{emp.emp_code}</span>
                              {notes.length > 0 && <> · {notes.join(' · ')}</>}
                              {!emp.contract_start && <> · <span className="text-sand-700">no joining date</span></>}
                            </span>
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right font-mono">{money(calc.basic)}</td>
                        <td className="px-4 py-3 text-right font-mono">{money(calc.allowances)}</td>
                        <td className="px-4 py-3 text-right font-mono text-sage-700">{calc.additions ? `+${money(calc.additions)}` : '—'}</td>
                        <td className="px-4 py-3 text-right font-mono text-brand-700">{calc.deductions ? `−${money(calc.deductions)}` : '—'}</td>
                        <td className="px-4 py-3 text-right font-mono font-medium text-ink-900">{money(calc.net)}</td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {canRun && !missing && (
                            <button onClick={() => setAdjusting(emp)} title="Add bonus or deduction" aria-label={`Add bonus or deduction for ${emp.name}`} className="p-1.5 rounded-md text-ink-500 hover:bg-cream-200 cursor-pointer">
                              <Plus className="w-4 h-4" />
                            </button>
                          )}
                          <button onClick={() => openSlip(saved, calc)} title="View payslip" aria-label={`View payslip for ${emp.name}`} className="p-1.5 rounded-md text-ink-500 hover:bg-cream-200 cursor-pointer">
                            <Printer className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {rows.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-ink-800 font-semibold text-ink-900">
                    <td className="px-4 py-3">Total</td>
                    <td className="px-4 py-3 text-right font-mono">{money(rows.reduce((s, r) => s + r.calc.basic, 0))}</td>
                    <td className="px-4 py-3 text-right font-mono">{money(rows.reduce((s, r) => s + r.calc.allowances, 0))}</td>
                    <td className="px-4 py-3 text-right font-mono">{money(totals.additions)}</td>
                    <td className="px-4 py-3 text-right font-mono">{money(totals.deductions)}</td>
                    <td className="px-4 py-3 text-right font-mono">{money(totals.net)}</td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </TableCard>

          {adjustments.length > 0 && (
            <div className="card p-5 space-y-3">
              <h3 className="font-display text-base font-semibold text-ink-900">Bonuses and deductions this month</h3>
              <ul className="divide-y divide-ink-200 border-y border-ink-200">
                {adjustments.map((a) => {
                  const emp = data.employeesById.get(String(a.employee_id));
                  const k = ADJUSTMENT_KINDS[a.kind] || ADJUSTMENT_KINDS.bonus;
                  return (
                    <li key={a.id} className="flex items-center gap-3 py-2">
                      <span className={`stamp ${k.sign > 0 ? 'bg-sage-50 text-sage-800 border-sage-500' : 'bg-brand-50 text-brand-700 border-brand-500'}`}>{k.label}</span>
                      <span className="flex-1 min-w-0">
                        <span className="font-semibold text-ink-900">{emp?.name || 'Former employee'}</span>
                        {a.note && <span className="text-ink-500"> · {a.note}</span>}
                      </span>
                      <span className={`font-mono ${k.sign > 0 ? 'text-sage-700' : 'text-brand-700'}`}>
                        {k.sign > 0 ? '+' : '−'}
                        {money(a.amount)}
                      </span>
                      {canRun && (
                        <button onClick={() => removeAdjustment(a)} aria-label="Remove" className="p-1.5 rounded-md text-ink-400 hover:text-brand-700 hover:bg-brand-50 cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <p className="text-ink-500 leading-relaxed max-w-3xl">
            How it is worked out: basic salary plus allowances, reduced for people who joined or left during the month. Unpaid leave (and, if ticked, working days with no clock-in) is deducted at (basic + allowances) ÷ 30 per working day.
            Weekends and public holidays from the calendar are never counted. Issuing payslips saves a copy for each person and sends them a notification; you can re-issue after changes.
          </p>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="card border-l-4 border-l-brand-600 p-4 sm:col-span-1">
              <p className="font-semibold text-ink-600">Total end-of-service owed today</p>
              <p className="font-mono text-2xl text-ink-900 mt-1">
                {money(liability)} <span className="text-[11px] font-sans font-semibold text-ink-500">{CURRENCY}</span>
              </p>
            </div>
            <p className="sm:col-span-2 card p-4 text-ink-600 leading-relaxed">
              <Landmark className="w-4 h-4 inline mr-1.5 text-brand-600" />
              UAE end-of-service gratuity: nothing in the first year, then 21 days of <strong>basic</strong> salary for each of the first 5 years and 30 days for each year after, capped at 2 years’ basic pay. Part years count pro rata and unpaid leave is not counted. This is an estimate to plan with, not legal advice.
            </p>
          </div>
          <TableCard>
            <table className={tableClass}>
              <thead>
                <tr className={theadRowClass}>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Contract</th>
                  <th className="px-4 py-3 text-right">Basic salary</th>
                  <th className="px-4 py-3 text-right">Gratuity today</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-200">
                {gratuityRows.map(({ e, g }) => (
                  <tr key={e.id}>
                    <td className="px-4 py-3">
                      <span className="block font-semibold text-ink-900">{e.name}</span>
                      <span className="block text-[11px] text-ink-500 font-mono">{e.emp_code}</span>
                    </td>
                    <td className="px-4 py-3 font-mono">{e.contract_start || <span className="font-sans text-sand-700">Add joining date</span>}</td>
                    <td className="px-4 py-3">{g ? serviceLabel(g.years) : '—'}</td>
                    <td className="px-4 py-3">{e.contract_type === 'Limited' ? `Ends ${e.contract_end || '?'}` : 'Unlimited'}</td>
                    <td className="px-4 py-3 text-right font-mono">{money(e.salary)}</td>
                    <td className="px-4 py-3 text-right font-mono font-medium text-ink-900">{g ? (g.eligible ? money(g.amount) : <span className="font-sans text-ink-500">Under 1 year</span>) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
        </>
      )}

      {adjusting && <AdjustmentModal employees={staff} period={period} initialEmployee={adjusting.id ? adjusting : null} onClose={() => setAdjusting(null)} onSaved={reload} />}

      {viewing && (
        <Modal
          title={`Payslip · ${viewing.slip.employee_name}`}
          subtitle={viewing.draft ? 'Preview: not issued yet' : 'Issued payslip'}
          onClose={() => setViewing(null)}
          size="xl"
          actions={
            <button onClick={() => window.print()} className={`${buttonClass.primary} text-xs`}>
              <Printer className="w-4 h-4" /> Print / PDF
            </button>
          }
        >
          <Payslip slip={viewing.slip} draft={viewing.draft} />
        </Modal>
      )}

      {confirmClose && (
        <Modal title={`Issue payslips for ${periodLabel(period)}?`} onClose={() => setConfirmClose(false)} size="sm">
          <p className="text-ink-700 leading-relaxed">
            This saves a payslip for {rows.filter((r) => r.calc.gross > 0).length} people (net total <strong className="font-mono">{money(totals.net)} {CURRENCY}</strong>) and notifies each of them.
            {issued && ' Payslips already issued for this month will be replaced with the new numbers.'}
          </p>
          <div className="flex justify-end gap-2 pt-4 border-t border-ink-200">
            <button onClick={() => setConfirmClose(false)} className={buttonClass.ghost}>
              Cancel
            </button>
            <button onClick={issuePayslips} disabled={busy} className={buttonClass.primary}>
              <Wallet className="w-4 h-4" /> {busy ? 'Issuing...' : 'Issue payslips'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
