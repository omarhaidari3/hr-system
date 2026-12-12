import { getLocalDateString } from './dates';
import { countWorkingDays, datesBetween, isWorkingDay, monthRange } from './workCalendar';

const num = (v) => Number.parseFloat(v) || 0;
const round2 = (v) => Math.round(v * 100) / 100;

export const allowancesOf = (emp) => num(emp.housing_allowance) + num(emp.transport_allowance) + num(emp.other_allowance);
export const grossMonthly = (emp) => num(emp.salary) + allowancesOf(emp);

export const ADJUSTMENT_KINDS = {
  bonus: { label: 'Bonus', sign: 1 },
  overtime: { label: 'Overtime', sign: 1 },
  allowance: { label: 'Extra allowance', sign: 1 },
  deduction: { label: 'Deduction', sign: -1 }
};

/**
 * One person's pay for one month.
 * - Basic + allowances, reduced for a part month (joined or contract ended in the month).
 * - Unpaid leave and (optionally) days with no clock-in are deducted at
 *   (basic + allowances) / 30 per working day, the usual UAE practice.
 * - Bonuses, overtime and deductions added by HR for that month.
 */
export function computePayslip(emp, { period, adjustments = [], leaveRequests = [], attendance = [], weekend, holidaySet, deductAbsences = false, today = getLocalDateString() }) {
  const { start, end, days: monthDays } = monthRange(period);
  const basic = num(emp.salary);
  const allowances = allowancesOf(emp);
  const lines = [];

  // Part month: joined after the 1st or contract ended before month end.
  const from = emp.contract_start && emp.contract_start > start ? emp.contract_start : start;
  const to = emp.contract_end && emp.contract_end < end ? emp.contract_end : end;
  const paidCalendarDays = from > to ? 0 : datesBetween(from, to).length;
  const factor = paidCalendarDays / monthDays;

  const basicPaid = round2(basic * factor);
  const allowancesPaid = round2(allowances * factor);
  lines.push({ label: 'Basic salary', amount: basicPaid, type: 'earning' });
  [
    ['Housing allowance', emp.housing_allowance],
    ['Transport allowance', emp.transport_allowance],
    ['Other allowance', emp.other_allowance]
  ].forEach(([label, value]) => num(value) > 0 && lines.push({ label, amount: round2(num(value) * factor), type: 'earning' }));
  if (factor < 1 && factor > 0) {
    lines.push({ label: `Part month: ${paidCalendarDays} of ${monthDays} days`, amount: 0, type: 'note' });
  }

  const dailyRate = (basic + allowances) / 30;
  const mine = (rows) => rows.filter((r) => String(r.employee_id) === String(emp.id));

  // Approved leave inside this month
  const approved = mine(leaveRequests).filter((l) => l.status === 'Approved' && l.start_date <= to && l.end_date >= from);
  const onLeave = new Set();
  let unpaidDays = 0;
  approved.forEach((l) => {
    datesBetween(l.start_date > from ? l.start_date : from, l.end_date < to ? l.end_date : to).forEach((d) => {
      if (!isWorkingDay(d, weekend, holidaySet)) return;
      onLeave.add(d);
      if (l.type === 'Unpaid Leave') unpaidDays += 1;
    });
  });
  if (unpaidDays) lines.push({ label: `Unpaid leave (${unpaidDays} day${unpaidDays > 1 ? 's' : ''})`, amount: round2(unpaidDays * dailyRate), type: 'deduction' });

  // Working days with no clock-in (only counted up to today)
  const workedDates = new Set(mine(attendance).filter((a) => a.clock_in).map((a) => String(a.work_date).slice(0, 10)));
  const lastCounted = to < today ? to : today;
  const absentDays =
    from > lastCounted ? 0 : datesBetween(from, lastCounted).filter((d) => isWorkingDay(d, weekend, holidaySet) && !onLeave.has(d) && !workedDates.has(d)).length;
  if (deductAbsences && absentDays) {
    lines.push({ label: `Absent, no clock-in (${absentDays} day${absentDays > 1 ? 's' : ''})`, amount: round2(absentDays * dailyRate), type: 'deduction' });
  }

  // HR adjustments for the month
  mine(adjustments)
    .filter((a) => a.period === period)
    .forEach((a) => {
      const kind = ADJUSTMENT_KINDS[a.kind] || ADJUSTMENT_KINDS.bonus;
      lines.push({ label: a.note ? `${kind.label}: ${a.note}` : kind.label, amount: round2(num(a.amount)), type: kind.sign > 0 ? 'earning' : 'deduction', adjustmentId: a.id });
    });

  const earnings = lines.filter((l) => l.type === 'earning').reduce((s, l) => s + l.amount, 0);
  const deductions = lines.filter((l) => l.type === 'deduction').reduce((s, l) => s + l.amount, 0);
  const additions = lines.filter((l) => l.type === 'earning' && l.adjustmentId).reduce((s, l) => s + l.amount, 0);

  return {
    employee_id: String(emp.id),
    period,
    employee_name: emp.name,
    emp_code: emp.emp_code,
    job_title: emp.role,
    department: emp.department,
    iban: emp.iban || null,
    basic: basicPaid,
    allowances: allowancesPaid,
    additions: round2(additions),
    deductions: round2(deductions),
    gross: round2(earnings),
    net: round2(Math.max(0, earnings - deductions)),
    working_days: from > to ? 0 : countWorkingDays(from, to, weekend, holidaySet),
    unpaid_days: unpaidDays,
    absent_days: absentDays,
    lines
  };
}

/**
 * UAE end-of-service gratuity (Federal Decree-Law 33 of 2021), on basic salary:
 *   less than 1 year: nothing
 *   first 5 years: 21 days' basic pay per year
 *   after 5 years: 30 days' basic pay per year
 *   capped at 2 years' basic pay. Part years count pro rata.
 * Unpaid leave days are not counted as service. This is an estimate.
 */
export function gratuity(emp, asOf = getLocalDateString()) {
  if (!emp?.contract_start) return null;
  const end = emp.contract_end && emp.contract_end < asOf ? emp.contract_end : asOf;
  const serviceDays = Math.max(0, (new Date(`${end}T00:00:00`) - new Date(`${emp.contract_start}T00:00:00`)) / 86400000 + 1 - num(emp.leave_unpaid_taken));
  const years = serviceDays / 365;
  const dailyBasic = num(emp.salary) / 30;
  let amount = 0;
  if (years >= 1) {
    amount = Math.min(years, 5) * 21 * dailyBasic + Math.max(0, years - 5) * 30 * dailyBasic;
    amount = Math.min(amount, num(emp.salary) * 24);
  }
  return { years, amount: round2(amount), eligible: years >= 1 };
}

export const serviceLabel = (years) => {
  const y = Math.floor(years);
  const m = Math.floor((years - y) * 12);
  return [y && `${y} year${y > 1 ? 's' : ''}`, `${m} month${m === 1 ? '' : 's'}`].filter(Boolean).join(', ');
};
