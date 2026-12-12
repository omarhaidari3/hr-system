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

// UAE leave pay rules (Federal Decree-Law 33 of 2021, as summarised on u.ae).
export const UNPAID_TYPES = ['Unpaid Leave', 'Hajj Leave'];
const SICK = { full: 15, half: 30 }; // then unpaid, up to 90 days a year
const MATERNITY = { full: 45, half: 15 }; // calendar days

// Pay rate for each sick working day in a calendar year: 1 = full pay, 0.5 = half pay, 0 = unpaid.
function sickPayRates(approved, year, weekend, holidaySet) {
  const days = approved
    .filter((l) => l.type === 'Sick Leave')
    .flatMap((l) => datesBetween(l.start_date, l.end_date))
    .filter((d) => d.startsWith(year) && isWorkingDay(d, weekend, holidaySet))
    .sort();
  const rates = new Map();
  [...new Set(days)].forEach((d, i) => rates.set(d, i < SICK.full ? 1 : i < SICK.full + SICK.half ? 0.5 : 0));
  return rates;
}

/**
 * One person's pay for one month.
 * - Basic + allowances, reduced for a part month (joined or contract ended in the month).
 * - Unpaid leave, Hajj leave and (optionally) days with no clock-in are deducted at
 *   (basic + allowances) / 30 per working day, the usual UAE practice.
 * - Sick leave: first 15 days in the year at full pay, next 30 at half pay, then unpaid.
 * - Maternity leave: 45 days full pay, 15 days half pay, then unpaid.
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
  const allApproved = mine(leaveRequests).filter((l) => l.status === 'Approved' && l.start_date && l.end_date);
  const approved = allApproved.filter((l) => l.start_date <= to && l.end_date >= from);
  const sickRate = sickPayRates(allApproved, period.slice(0, 4), weekend, holidaySet);
  const onLeave = new Set();
  let unpaidDays = 0;
  let sickHalf = 0;
  let sickNone = 0;
  let maternityHalf = 0;
  let maternityNone = 0;
  approved.forEach((l) => {
    const first = l.start_date > from ? l.start_date : from;
    const last = l.end_date < to ? l.end_date : to;
    if (l.type === 'Maternity Leave') {
      // Counted in calendar days from the first day of the leave.
      const all = datesBetween(l.start_date, l.end_date);
      all.forEach((d, i) => {
        if (d < first || d > last) return;
        if (isWorkingDay(d, weekend, holidaySet)) onLeave.add(d);
        if (i >= MATERNITY.full + MATERNITY.half) maternityNone += 1;
        else if (i >= MATERNITY.full) maternityHalf += 1;
      });
      return;
    }
    datesBetween(first, last).forEach((d) => {
      if (!isWorkingDay(d, weekend, holidaySet)) return;
      onLeave.add(d);
      if (UNPAID_TYPES.includes(l.type)) unpaidDays += 1;
      if (l.type === 'Sick Leave') {
        const rate = sickRate.get(d) ?? 1;
        if (rate === 0.5) sickHalf += 1;
        if (rate === 0) sickNone += 1;
      }
    });
  });
  const plural = (n) => `${n} day${n > 1 ? 's' : ''}`;
  if (unpaidDays) lines.push({ label: `Unpaid leave (${plural(unpaidDays)})`, amount: round2(unpaidDays * dailyRate), type: 'deduction' });
  if (sickHalf) lines.push({ label: `Sick leave at half pay (${plural(sickHalf)})`, amount: round2(sickHalf * dailyRate * 0.5), type: 'deduction' });
  if (sickNone) lines.push({ label: `Sick leave unpaid, over 45 days (${plural(sickNone)})`, amount: round2(sickNone * dailyRate), type: 'deduction' });
  if (maternityHalf) lines.push({ label: `Maternity leave at half pay (${plural(maternityHalf)})`, amount: round2(maternityHalf * dailyRate * 0.5), type: 'deduction' });
  if (maternityNone) lines.push({ label: `Maternity leave unpaid, over 60 days (${plural(maternityNone)})`, amount: round2(maternityNone * dailyRate), type: 'deduction' });
  unpaidDays += sickNone + maternityNone;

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
