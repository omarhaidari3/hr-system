// Countries a company can pick, each with its usual currency.
// Wasl is made first for the UAE: the WPS salary file, Emirates ID and labour card,
// UAE holidays and the UAE end-of-service gratuity show only for UAE companies.
import { COMPANY } from './config';

export const UAE = 'United Arab Emirates';

export const COUNTRIES = [
  [UAE, 'AED'],
  ['Saudi Arabia', 'SAR'],
  ['Qatar', 'QAR'],
  ['Kuwait', 'KWD'],
  ['Bahrain', 'BHD'],
  ['Oman', 'OMR'],
  ['Egypt', 'EGP'],
  ['Jordan', 'JOD'],
  ['Lebanon', 'USD'],
  ['Iraq', 'IQD'],
  ['Morocco', 'MAD'],
  ['Turkey', 'TRY'],
  ['Pakistan', 'PKR'],
  ['India', 'INR'],
  ['Afghanistan', 'AFN'],
  ['Bangladesh', 'BDT'],
  ['Philippines', 'PHP'],
  ['Malaysia', 'MYR'],
  ['Singapore', 'SGD'],
  ['United Kingdom', 'GBP'],
  ['Ireland', 'EUR'],
  ['Germany', 'EUR'],
  ['France', 'EUR'],
  ['Netherlands', 'EUR'],
  ['Spain', 'EUR'],
  ['Italy', 'EUR'],
  ['United States', 'USD'],
  ['Canada', 'CAD'],
  ['Australia', 'AUD'],
  ['South Africa', 'ZAR'],
  ['Nigeria', 'NGN'],
  ['Kenya', 'KES'],
  ['Other', 'USD']
];

export const CURRENCIES = [...new Set(COUNTRIES.map(([, c]) => c).concat(['USD', 'EUR', 'GBP']))].sort();

export const currencyFor = (country) => COUNTRIES.find(([name]) => name === country)?.[1] || 'USD';

// A company with no country saved yet counts as a UAE company (the default).
export const isUAE = () => !COMPANY.country || /emirates|^\s*u\.?a\.?e\.?\s*$/i.test(COMPANY.country);
