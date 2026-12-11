// Company-wide settings. Values come from .env so each company can set its own.
const env = import.meta.env;

export const COMPANY = {
  name: env.VITE_COMPANY_NAME || 'Executive Enterprises LLC',
  address: env.VITE_COMPANY_ADDRESS || 'Business Bay, Commercial Tower, Level 14 • Dubai, United Arab Emirates',
  license: env.VITE_COMPANY_LICENSE || '884920',
  trn: env.VITE_COMPANY_TRN || '100489392000003',
  country: env.VITE_COMPANY_COUNTRY || 'United Arab Emirates',
  refPrefix: env.VITE_COMPANY_REF_PREFIX || 'EE'
};

export const CURRENCY = env.VITE_CURRENCY || 'AED';

export const formatMoney = (value) => `${Number(value || 0).toLocaleString()} ${CURRENCY}`;

export const DEPARTMENTS = ['Engineering', 'Operations', 'Finance', 'Design', 'Logistics', 'Support', 'Executive Board'];

// Chart colors, drawn from the brand palette
export const DEPT_COLORS = {
  Engineering: '#A52A2A',
  Operations: '#8F9779',
  Finance: '#D2B48C',
  Design: '#6F1C1C',
  Logistics: '#585F47',
  Support: '#AD8550',
  'Executive Board': '#4A423A',
  Other: '#CBC2B7'
};

export const DOC_TYPES = [
  'Salary Certificate',
  'Salary Transfer Letter',
  'No Objection Certificate (NOC)',
  'Employment Certificate',
  'Experience Certificate'
];

export const LEAVE_TYPES = ['Annual Leave', 'Sick Leave', 'Unpaid Leave'];

export const REQUEST_CATEGORIES = ['Salary Advance', 'Personal Loan', 'Equipment / Asset'];

// ---- Roles & permissions --------------------------------------------------
// The database enforces the same rules (see supabase/migrations). These only
// decide what the screens show.
export const ROLES = [
  { value: 'employee', label: 'Employee' },
  { value: 'manager', label: 'Manager' },
  { value: 'hr_admin', label: 'HR Admin' },
  { value: 'ceo', label: 'CEO' },
  { value: 'owner', label: 'Owner' }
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
