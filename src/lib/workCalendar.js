import { getLocalDateString } from './dates';
import { LOCALE } from '../i18n';

// Weekend days use ISO numbers: 1 = Monday ... 6 = Saturday, 7 = Sunday.
export const DEFAULT_WEEKEND = [6, 7];
export const WEEKDAYS = [
  [1, 'Mon'],
  [2, 'Tue'],
  [3, 'Wed'],
  [4, 'Thu'],
  [5, 'Fri'],
  [6, 'Sat'],
  [7, 'Sun']
];

const parse = (value) => (value instanceof Date ? new Date(value) : new Date(`${String(value).slice(0, 10)}T00:00:00`));
export const isoDay = (date) => ((date.getDay() + 6) % 7) + 1;

// Every date from start to end (both included), as YYYY-MM-DD.
export function datesBetween(start, end) {
  if (!start || !end) return [];
  const out = [];
  const d = parse(start);
  const last = parse(end);
  while (d <= last) {
    out.push(getLocalDateString(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export const isWorkingDay = (dateStr, weekend = DEFAULT_WEEKEND, holidaySet = new Set()) =>
  !weekend.includes(isoDay(parse(dateStr))) && !holidaySet.has(dateStr);

// Working days between two dates, skipping the weekend and public holidays.
export const countWorkingDays = (start, end, weekend, holidaySet) =>
  datesBetween(start, end).filter((d) => isWorkingDay(d, weekend, holidaySet)).length;

// "2026-12" -> first and last date of that month.
export function monthRange(period) {
  const [y, m] = period.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const last = new Date(y, m, 0);
  return { start: getLocalDateString(first), end: getLocalDateString(last), days: last.getDate() };
}

export const currentPeriod = () => getLocalDateString().slice(0, 7);

export const periodLabel = (period, locale = LOCALE) => {
  const [y, m] = period.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
};

export const shiftPeriod = (period, by) => {
  const [y, m] = period.split('-').map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

// Fixed-date UAE public holidays. Islamic holidays (Eid, Hijri New Year,
// the Prophet's birthday) move every year, so HR adds those by hand.
export const UAE_FIXED_HOLIDAYS = (year) => [
  [`${year}-01-01`, "New Year's Day"],
  [`${year}-12-01`, 'Commemoration Day'],
  [`${year}-12-02`, 'National Day'],
  [`${year}-12-03`, 'National Day holiday']
];
