import { t } from '../i18n';
// Company details. Before sign-in these come from .env (shown on the sign-in page);
// after sign-in they are replaced by the signed-in person's company from the database.
const env = import.meta.env;

export const COMPANY = {
  id: null,
  logo_url: null,
  brand_color: null,
  theme: null,
  slug: null,
  documents: null,
  name: env.VITE_COMPANY_NAME || 'Wasl',
  address: env.VITE_COMPANY_ADDRESS || '',
  license: env.VITE_COMPANY_LICENSE || '',
  trn: env.VITE_COMPANY_TRN || '',
  country: env.VITE_COMPANY_COUNTRY || 'United Arab Emirates',
  currency: env.VITE_CURRENCY || 'AED',
  refPrefix: env.VITE_COMPANY_REF_PREFIX || ''
};

// Fill COMPANY with the signed-in company's row (empty fields keep the defaults).
export function applyCompany(row) {
  if (!row) return;
  COMPANY.id = row.id;
  COMPANY.logo_url = row.logo_url || null;
  COMPANY.brand_color = row.brand_color || null;
  COMPANY.theme = row.theme || null;
  COMPANY.slug = row.slug || null;
  COMPANY.documents = row.documents || null;
  for (const [key, column] of [['name', 'name'], ['address', 'address'], ['license', 'license'], ['trn', 'trn'], ['country', 'country'], ['currency', 'currency'], ['refPrefix', 'ref_prefix']]) {
    COMPANY[key] = row[column] || '';
  }
}

// The signed-in company's currency (each company picks its own; AED by default).
export const currency = () => COMPANY.currency || 'AED';

export const formatMoney = (value) => `${Number(value || 0).toLocaleString()} ${currency()}`;

export const DEPARTMENTS = ['Engineering', 'Operations', 'Finance', 'Design', 'Logistics', 'Support', 'Executive Board'];

// Chart colours: shades of the company's own colour
export const DEPT_COLORS = {
  Engineering: 'var(--color-brand-600)',
  Operations: 'var(--color-brand-300)',
  Finance: 'var(--color-brand-800)',
  Design: 'var(--color-brand-400)',
  Logistics: 'var(--color-brand-950)',
  Support: 'var(--color-brand-200)',
  'Executive Board': 'var(--color-brand-700)',
  Other: 'var(--color-ink-300)'
}

export const DOC_TYPES = [
  'Salary Certificate',
  'Salary Transfer Letter',
  'No Objection Certificate (NOC)',
  'Employment Certificate',
  'Experience Certificate'
];

// UAE private-sector leave (Federal Decree-Law 33 of 2021, as summarised on u.ae).
export const LEAVE_TYPES = ['Annual Leave', 'Sick Leave', 'Maternity Leave', 'Parental Leave', 'Bereavement Leave', 'Study Leave', 'Hajj Leave', 'Unpaid Leave'];

export const LEAVE_INFO = {
  'Annual Leave': '30 days a year after the first year (2 days a month from 6 to 12 months).',
  'Sick Leave': 'Up to 90 days a year after probation: 15 days full pay, 30 days half pay, then unpaid. A medical report is needed.',
  'Maternity Leave': '60 days: 45 days full pay and 15 days half pay.',
  'Parental Leave': '5 working days, paid, within 6 months of the birth. For mothers and fathers.',
  'Bereavement Leave': 'Paid: 5 days for a spouse, 3 days for a parent, child, sibling, grandchild or grandparent.',
  'Study Leave': '10 working days a year, paid, for exams. After 2 years of service.',
  'Hajj Leave': 'Up to 30 days, unpaid, once while working for this company.',
  'Unpaid Leave': 'Taken off your pay for each working day.'
};

// Documents with an expiry date. HR is reminded before each one expires.
export const EXPIRY_DOCS = [
  ['visa_expiry', 'Visa'],
  ['passport_expiry', 'Passport'],
  ['emirates_id_expiry', 'Emirates ID'],
  ['labour_card_expiry', 'Labour card'],
  ['insurance_expiry', 'Health insurance']
];

export const REQUEST_CATEGORIES = ['Salary Advance', 'Personal Loan', 'Equipment / Asset'];
// Approved money requests get a printable payment receipt.
export const hasReceipt = (req) => req?.status === 'Approved' && /advance|loan/i.test(req.category || '') && Number(req.amount) > 0;

// ---- Roles & permissions --------------------------------------------------
// The database enforces the same rules (see supabase/migrations). These only
// decide what the screens show.
export const ROLES = [
  { value: 'employee', label: t("Employee") },
  { value: 'manager', label: t("Manager") },
  { value: 'hr_admin', label: t("HR Admin") },
  { value: 'ceo', label: t("CEO") },
  { value: 'owner', label: t("Owner") }
];

export const roleLabel = (role) => ROLES.find((r) => r.value === role)?.label || 'Employee';

const PERMISSIONS = {
  viewSalaries: ['owner', 'ceo', 'hr_admin'],
  manageEmployees: ['owner', 'hr_admin'],
  approveLeave: ['owner', 'ceo', 'hr_admin', 'manager'],
  approveRequests: ['owner', 'ceo', 'hr_admin'],
  certifyDocuments: ['owner', 'ceo', 'hr_admin'],
  viewReports: ['owner', 'ceo', 'hr_admin'],
  chat: ['owner', 'ceo', 'hr_admin', 'manager']
};

export const MANAGEMENT_ROLES = ['owner', 'ceo', 'hr_admin', 'manager'];

export const can = (role, permission) => (PERMISSIONS[permission] || []).includes(role);

export const isManagementRole = (role) => MANAGEMENT_ROLES.includes(role);
