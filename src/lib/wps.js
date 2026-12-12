import { monthRange } from './workCalendar';
import { t } from '../i18n';

// UAE Wage Protection System (WPS) salary file, the ".SIF" file the bank or exchange house uploads.
//
// One EDR line per person, then one SCR line at the end. Comma separated, no header, CRLF line ends.
//   EDR, person ID (14), employee bank routing code (9), IBAN, pay start, pay end, days in period,
//        fixed pay, variable pay, unpaid leave days
//   SCR, establishment ID (13), employer bank routing code (9), file date, file time (HHMM),
//        salary month (MMYYYY), number of EDR lines, total paid, AED, reference
// File name: establishment ID + YYMMDDHHMMSS + .SIF
// Banks differ slightly, so HR should check the first file with their bank or WPS agent.

const digits = (v) => String(v ?? '').replace(/\D/g, '');
const pad = (n, len = 2) => String(n).padStart(len, '0');
const amount = (v) => (Math.round(Number(v || 0) * 100) / 100).toFixed(2);

export const cleanIban = (v) => String(v ?? '').replace(/\s+/g, '').toUpperCase();

// What is missing for one person, in plain words.
export function personProblems(emp) {
  const problems = [];
  if (digits(emp.labour_card_number).length !== 14) problems.push(t("labour card / person ID (14 digits)"));
  if (digits(emp.bank_routing_code).length !== 9) problems.push(t("bank routing code (9 digits)"));
  if (!/^AE\d{21}$/.test(cleanIban(emp.iban))) problems.push(t("IBAN (AE + 21 digits)"));
  return problems;
}

export function companyProblems(settings) {
  const problems = [];
  if (digits(settings?.mohre_establishment_id).length !== 13) problems.push(t("MOHRE establishment ID (13 digits)"));
  if (digits(settings?.employer_routing_code).length !== 9) problems.push(t("company bank's routing code (9 digits)"));
  return problems;
}

/**
 * rows: [{ emp, calc }] from the payroll page. Only people with net pay above 0 are paid.
 * Returns the file name, the file text, who was left out and why, and the total.
 */
export function buildSif(rows, settings, period, now = new Date()) {
  const { start, end, days } = monthRange(period);
  const paid = rows.filter(({ calc }) => calc.net > 0);
  const skipped = [];
  const lines = [];
  let total = 0;

  paid.forEach(({ emp, calc }) => {
    const problems = personProblems(emp);
    if (problems.length) return skipped.push({ emp, problems });
    const variable = Math.min(calc.additions || 0, calc.net);
    const fixed = calc.net - variable;
    total += Number(amount(fixed)) + Number(amount(variable));
    lines.push(
      ['EDR', digits(emp.labour_card_number), digits(emp.bank_routing_code), cleanIban(emp.iban), start, end, days, amount(fixed), amount(variable), calc.unpaid_days || 0].join(',')
    );
  });

  const employerId = digits(settings?.mohre_establishment_id).padStart(13, '0');
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}`;
  const [year, month] = period.split('-');
  lines.push(['SCR', employerId, digits(settings?.employer_routing_code), date, time, `${month}${year}`, lines.length, amount(total), 'AED', 'NONE'].join(','));

  const stamp = `${String(now.getFullYear()).slice(2)}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return {
    fileName: `${employerId}${stamp}.SIF`,
    content: `${lines.join('\r\n')}\r\n`,
    count: lines.length - 1,
    total: Number(amount(total)),
    skipped
  };
}
