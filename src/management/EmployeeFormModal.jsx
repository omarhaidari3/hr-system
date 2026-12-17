import { useMemo, useRef, useState } from 'react';
import { BadgeCheck, Briefcase, Check, ChevronLeft, ChevronRight, Crown, FileSignature, FileText, IdCard, Mail, ShieldCheck, Trash2, UserCog, UserRound, UserX, Users, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { currency, DEPARTMENTS, ROLES, formatMoney, roleLabel } from '../lib/config';
import { isUAE } from '../lib/countries';
import { useToast } from '../components/toastContext';
import { getLocalDateString } from '../lib/dates';
import { Avatar, inputClass } from '../components/ui';
import { buttonClass } from '../components/styles';
import { sendInvite } from './invite';
import { AiFillSummary, DocumentDropZone } from '../ai/DocumentReader';
import { useAiEnabled } from '../ai/useAiEnabled';
import { t } from '../i18n';

// Labels for the fields the AI can read from documents.
const AI_LABELS = {
  name: t("Full name"),
  birth_date: t("Date of birth"),
  national_id: t("National ID"),
  passport_number: t("Passport number"),
  passport_expiry: t("Passport expiry"),
  visa_status: t("Visa type"),
  visa_expiry: t("Visa expiry"),
  email: t("Email"),
  phone: t("Phone"),
  role: t("Job title"),
  contract_start: t("Joining date"),
  contract_type: t("Contract type"),
  contract_end: t("Contract end"),
  salary: t("Basic salary"),
  housing_allowance: t("Housing allowance"),
  transport_allowance: t("Transport allowance"),
  other_allowance: t("Other allowance"),
  iban: t("IBAN")
};

// Only these columns are written, so ids, timestamps and login links are never overwritten.
const FIELDS = {
  emp_code: '',
  name: '',
  email: '',
  phone: '',
  role: '',
  department: DEPARTMENTS[0],
  system_role: 'employee',
  location: '',
  work_schedule: 'Mon–Fri, 9:00–18:00',
  salary: '',
  housing_allowance: '',
  transport_allowance: '',
  other_allowance: '',
  contract_start: '',
  contract_type: 'Unlimited',
  contract_end: '',
  probation_end: '',
  iban: '',
  bank_routing_code: '',
  leave_annual: 30,
  leave_sick: 90,
  birth_date: '',
  national_id: '',
  passport_number: '',
  passport_expiry: '',
  visa_status: '',
  visa_expiry: '',
  emirates_id_expiry: '',
  labour_card_number: '',
  labour_card_expiry: '',
  insurance_expiry: '',
  is_activated: true
};

const DATE_FIELDS = ['birth_date', 'passport_expiry', 'visa_expiry', 'emirates_id_expiry', 'labour_card_expiry', 'insurance_expiry', 'contract_start', 'contract_end', 'probation_end'];
const MONEY_FIELDS = ['salary', 'housing_allowance', 'transport_allowance', 'other_allowance'];

// Probation in the UAE is at most 6 months.
const sixMonthsAfter = (date) => {
  if (!date) return '';
  const d = new Date(`${date}T00:00:00`);
  d.setMonth(d.getMonth() + 6);
  d.setDate(d.getDate() - 1);
  return getLocalDateString(d);
};

const STEPS = [
  { id: 'personal', label: t("Personal details"), hint: t("Name and contact"), icon: UserRound },
  { id: 'job', label: t("Job"), hint: t("Position, schedule, leave"), icon: Briefcase },
  { id: 'contract', label: t("Contract & pay"), hint: t("Dates, salary, allowances"), icon: FileSignature },
  { id: 'access', label: t("System access"), hint: t("What they can see"), icon: ShieldCheck },
  { id: 'documents', label: t("Identity documents"), hint: t("Optional, can be added later"), icon: IdCard },
  { id: 'review', label: t("Review & invite"), hint: t("Check and confirm"), icon: BadgeCheck }
];

const ROLE_INFO = {
  employee: { icon: UserRound, text: t("Clocks in and out, requests leave, advances and letters, and chats with HR.") },
  manager: { icon: Users, text: t("Everything an employee can do, plus team attendance, leave approvals and staff chat.") },
  hr_admin: { icon: UserCog, text: t("Runs HR: adds staff, sees salaries, issues documents and approves requests.") },
  ceo: { icon: Briefcase, text: t("Sees the whole company, salaries and reports, and approves requests and documents.") },
  owner: { icon: Crown, text: t("Full control of the system, including adding other owners.") }
};

// Suggests the next free code, e.g. EMP-004 after EMP-003.
function nextEmployeeCode(employees = []) {
  let prefix = 'EMP-';
  let width = 3;
  let max = 0;
  employees.forEach((e) => {
    const match = /^(.*?)(\d+)$/.exec(e.emp_code || '');
    if (!match) return;
    const n = parseInt(match[2], 10);
    if (n > max) {
      max = n;
      prefix = match[1];
      width = match[2].length;
    }
  });
  return `${prefix}${String(max + 1).padStart(width, '0')}`;
}

function Field({ label, hint, required, optional, children, wide }) {
  return (
    <label className={`block ${wide ? 'sm:col-span-2' : ''}`}>
      <span className="flex items-baseline justify-between mb-1.5">
        <span className="text-ink-700 font-semibold">
          {label}
          {required && <span className="text-brand-600"> *</span>}
        </span>
        {optional && <span className="text-[10px] text-ink-400">{t("Optional")}</span>}
      </span>
      {children}
      {hint && <span className="text-[10px] text-ink-400 block mt-1">{hint}</span>}
    </label>
  );
}

function MoneyInput(props) {
  return (
    <span className="relative block">
      <input type="number" min="0" step="any" placeholder="0" {...props} className={`${inputClass} font-mono pe-14 text-sm`} />
      <span className="absolute end-3 top-1/2 -translate-y-1/2 text-ink-400 font-semibold">{currency()}</span>
    </span>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex justify-between gap-4 py-2 border-b border-cream-200 last:border-0">
      <span className="text-ink-500">{label}</span>
      <span className="font-semibold text-ink-900 text-end">{value || <span className="text-ink-300 font-normal">{t("Not set")}</span>}</span>
    </div>
  );
}

export default function EmployeeFormModal({ employee, employees = [], currentRole, currentEmployeeId, onClose, onSaved }) {
  const showToast = useToast();
  const isNew = !employee;
  const formRef = useRef(null);
  const suggestedCode = useMemo(() => nextEmployeeCode(employees), [employees]);
  const [form, setForm] = useState(() => {
    const initial = Object.fromEntries(Object.entries(FIELDS).map(([key, fallback]) => [key, employee?.[key] ?? fallback]));
    if (isNew) initial.emp_code = suggestedCode;
    return initial;
  });
  const [step, setStep] = useState(0);
  const [sendInviteEmail, setSendInviteEmail] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [aiSummary, setAiSummary] = useState(null);
  const aiOn = useAiEnabled();
  const canReadDocuments = aiOn && ['owner', 'hr_admin'].includes(currentRole);

  // Puts what the AI read into the form. Nothing is saved until "Save".
  const applyAi = ({ fields = {}, documents = [], warnings = [] }) => {
    const next = { ...form };
    const changes = [];
    Object.entries(fields).forEach(([key, raw]) => {
      if (!(key in AI_LABELS)) return;
      let value = String(raw).trim();
      if (DATE_FIELDS.includes(key) && !/^\d{4}-\d{2}-\d{2}$/.test(value)) return;
      if (MONEY_FIELDS.includes(key)) {
        value = String(parseFloat(value.replace(/[^\d.]/g, '')) || '');
        if (!value) return;
      }
      if (key === 'contract_type' && !['Limited', 'Unlimited'].includes(value)) return;
      if (key === 'iban') value = value.replace(/\s+/g, '').toUpperCase();
      if (key === 'email') value = value.toLowerCase();
      if (String(next[key] ?? '') === value) return;
      changes.push({ key, label: AI_LABELS[key], before: next[key] ? String(next[key]) : '', after: value });
      next[key] = value;
    });
    if (next.contract_end && fields.contract_type !== 'Unlimited') next.contract_type = 'Limited';
    if (next.contract_start && !next.probation_end && isNew) next.probation_end = sixMonthsAfter(next.contract_start);
    setForm(next);
    setAiSummary({ changes, documents, warnings });
  };

  // Only owners can remove people, and never themselves.
  const canRemove = !isNew && currentRole === 'owner' && String(employee.id) !== String(currentEmployeeId);

  const deactivate = async () => {
    setBusy(true);
    const { error } = await supabase.from('employees').update({ is_activated: false }).eq('id', employee.id);
    setBusy(false);
    if (error) return showToast(error.message, 'error');
    onSaved();
    showToast(t("{v0} deactivated. They can no longer sign in, and their history is kept.", { v0: employee.name }));
    onClose();
  };

  const remove = async () => {
    setBusy(true);
    const { data: removed, error } = await supabase.from('employees').delete().eq('id', employee.id).select('id');
    setBusy(false);
    if (error) {
      if (error.code === '23503') {
        return showToast(t("{v0} has records (attendance, requests or documents) that depend on them, so they can't be deleted. Use \"Deactivate instead\" to hide them and block sign-in.", { v0: employee.name }), 'error');
      }
      return showToast(error.message, 'error');
    }
    if (!removed?.length) return showToast(t("Only an owner can remove members."), 'error');
    onSaved();
    showToast(t("{v0} removed from the team.", { v0: employee.name }));
    onClose();
  };

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  // Only an owner can create or promote another owner.
  const roleOptions = ROLES.filter((r) => r.value !== 'owner' || currentRole === 'owner' || employee?.system_role === 'owner');
  const codeTaken = employees.some((e) => e.id !== employee?.id && e.emp_code?.toUpperCase() === form.emp_code.trim().toUpperCase());
  const emailTaken = employees.some((e) => e.id !== employee?.id && e.email?.toLowerCase() === form.email.trim().toLowerCase());

  const isLast = step === STEPS.length - 1;
  const current = STEPS[step];

  // Checks the fields on the visible step before moving on.
  const validStep = () => {
    if (!formRef.current.reportValidity()) return false;
    if (current.id === 'personal' && (codeTaken || emailTaken)) {
      showToast(codeTaken ? t("That employee code is already used.") : t("Someone already has that email."), 'error');
      return false;
    }
    return true;
  };

  const goTo = (index) => {
    // When adding, you can go back freely but must finish each step to go forward.
    if (isNew && index > step && !validStep()) return;
    if (isNew && index > step + 1) return;
    setStep(index);
  };

  const save = async () => {
    const payload = {
      ...form,
      emp_code: form.emp_code.trim().toUpperCase(),
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      leave_annual: parseInt(form.leave_annual, 10) || 0,
      leave_sick: parseInt(form.leave_sick, 10) || 0
    };
    MONEY_FIELDS.forEach((key) => {
      payload[key] = parseFloat(payload[key]) || 0;
    });
    payload.iban = payload.iban ? payload.iban.replace(/\s+/g, '').toUpperCase() : null;
    if (payload.contract_type !== 'Limited') payload.contract_end = null;
    DATE_FIELDS.forEach((key) => {
      if (!payload[key]) payload[key] = null;
    });

    setBusy(true);
    try {
      if (isNew) {
        const { error } = await supabase.from('employees').insert([{ ...payload, status: 'Active', leave_unpaid_taken: 0 }]);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('employees').update(payload).eq('id', employee.id);
        if (error) throw error;
      }
      onSaved();
    } catch (err) {
      setBusy(false);
      if (/column|schema cache/i.test(err.message)) {
        return showToast(t("The database needs the new contract & payroll update first. Ask the owner to run 20261213000000_contracts_payroll.sql in Supabase."), 'error');
      }
      return showToast(err.message, 'error');
    }

    if (isNew && sendInviteEmail) {
      try {
        await sendInvite(payload.email);
        showToast(t("{v0} added. Invitation emailed to {v1}.", { v0: payload.name, v1: payload.email }));
      } catch (err) {
        showToast(t("{v0} was added, but the invitation email failed: {v1}. You can resend it from the directory.", { v0: payload.name, v1: err.message }), 'error');
      }
    } else {
      showToast(isNew ? t("{v0} added", { v0: payload.name }) : t("{v0} updated", { v0: payload.name }));
    }
    setBusy(false);
    onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validStep()) return;
    if (isNew && !isLast) return setStep(step + 1);
    save();
  };

  return (
    <div
      className="shade-in fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-ink-950/45 backdrop-blur-[2px] p-3 sm:p-6 overflow-y-auto"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-label={isNew ? t("Add a team member") : t("Edit {v0}", { v0: employee.name })} className="window-in w-full max-w-5xl my-4 grid md:grid-cols-[17rem_1fr] rounded-xl overflow-hidden shadow-2xl border border-ink-300 bg-cream-50 text-xs">
        {/* Left: steps and live preview */}
        <aside className="relative p-6 text-cream-50 bg-brand-800 texture-linen brand-panel flex flex-col gap-6">
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-white/60">{isNew ? t("New team member") : t("Edit team member")}</p>
            <h2 className="font-display text-2xl font-semibold mt-1">{isNew ? t("Add a member") : t("Update details")}</h2>
          </div>

          <ol className="space-y-1">
            {STEPS.map((s, i) => {
              const done = isNew ? i < step : false;
              const active = i === step;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-start transition cursor-pointer ${active ? 'bg-cream-100 text-brand-900 shadow-md shadow-black/20' : 'hover:bg-white/[0.07]'}`}
                  >
                    <span
                      className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 text-[11px] font-bold ring-1 ${
                        active ? 'bg-brand-600 text-white ring-brand-600' : done ? 'bg-sage-500 text-white ring-sage-400' : 'ring-white/25 text-cream-200'
                      }`}
                    >
                      {done ? <Check className="w-3.5 h-3.5" /> : i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className={`block font-semibold ${active ? '' : 'text-cream-50'}`}>{s.label}</span>
                      <span className={`block text-[10px] truncate ${active ? 'text-ink-500' : 'text-cream-200/60'}`}>{s.hint}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          {/* Live preview card */}
          <div className="mt-auto hidden md:block rounded-2xl bg-cream-50 text-ink-800 p-4 shadow-lg shadow-black/20 space-y-3">
            <p className="text-[9px] uppercase tracking-[0.16em] text-ink-400">{t("Preview")}</p>
            <div className="flex items-center gap-3">
              <Avatar name={form.name} url={employee?.avatar} className="h-11 w-11 rounded-xl" />
              <div className="min-w-0">
                <p className="font-display text-sm font-semibold text-ink-900 truncate">{form.name || t("Full name")}</p>
                <p className="text-[10px] text-ink-500 truncate">{form.role || t("Job title")}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100 font-mono text-[10px]">{form.emp_code || 'CODE'}</span>
              <span className="px-2 py-0.5 rounded-full bg-sage-50 text-sage-700 ring-1 ring-inset ring-sage-200 text-[10px]">{form.department}</span>
              <span className="px-2 py-0.5 rounded-full bg-sand-50 text-sand-700 ring-1 ring-inset ring-sand-200 text-[10px]">{roleLabel(form.system_role)}</span>
            </div>
          </div>
        </aside>

        {/* Right: the current step */}
        <form ref={formRef} onSubmit={handleSubmit} className="relative flex flex-col min-h-[34rem]">
          <header className="flex items-start justify-between gap-3 px-6 sm:px-8 pt-6 pb-4 border-b border-cream-300">
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-brand-600 font-semibold">
                {t("Step")}{' '}{step + 1}{' '}{t("of")}{' '}{STEPS.length}
              </p>
              <h3 className="font-display text-xl font-semibold text-ink-900 mt-0.5">{current.label}</h3>
            </div>
            <button type="button" onClick={onClose} aria-label={t("Close")} className="p-1.5 rounded-lg text-ink-400 hover:text-ink-700 hover:bg-cream-200 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </header>
          <div className="h-1 bg-cream-200">
            <div className="h-full bg-brand-600 transition-all duration-300" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
          </div>

          <div className="flex-1 px-6 sm:px-8 py-6">
            {canReadDocuments && (current.id === 'personal' || current.id === 'documents') && <DocumentDropZone onResult={applyAi} />}
            <AiFillSummary summary={aiSummary} onDismiss={() => setAiSummary(null)} />
            {current.id === 'personal' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label={t("Full legal name")} required wide>
                  <input required autoFocus placeholder={t("As written on the passport")} value={form.name} onChange={set('name')} className={inputClass} />
                </Field>
                <Field label={t("Work email")} required hint={isNew ? t("They will sign in with this email.") : t("Changing this does not change their login email.")}>
                  <input required type="email" placeholder={t("name@company.com")} value={form.email} onChange={set('email')} className={`${inputClass} ${emailTaken ? '!border-brand-400' : ''}`} />
                  {emailTaken && <span className="text-[10px] text-brand-700 block mt-1">{t("Someone already has this email.")}</span>}
                </Field>
                <Field label={t("Phone")} optional>
                  <input type="tel" placeholder="+971 50 000 0000" value={form.phone} onChange={set('phone')} className={inputClass} />
                </Field>
                <Field label={t("Employee code")} required hint={isNew ? t("Suggested automatically. You can change it.") : undefined}>
                  <input required placeholder={t("EMP-101")} value={form.emp_code} onChange={set('emp_code')} className={`${inputClass} font-mono uppercase ${codeTaken ? '!border-brand-400' : ''}`} />
                  {codeTaken && <span className="text-[10px] text-brand-700 block mt-1">{t("This code is already used.")}</span>}
                </Field>
                <Field label={t("Date of birth")} optional hint={t("Used for birthday reminders.")}>
                  <input type="date" value={form.birth_date || ''} onChange={set('birth_date')} className={inputClass} />
                </Field>
              </div>
            )}

            {current.id === 'job' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label={t("Job title")} required>
                  <input required autoFocus placeholder={t("e.g. Accountant")} value={form.role} onChange={set('role')} className={inputClass} />
                </Field>
                <Field label={t("Department")} required>
                  <select value={form.department} onChange={set('department')} className={inputClass}>
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {t(d)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("Work location")}>
                  <input value={form.location} onChange={set('location')} className={inputClass} />
                </Field>
                <Field label={t("Work schedule")}>
                  <input placeholder={t("Mon–Fri, 9:00–18:00")} value={form.work_schedule} onChange={set('work_schedule')} className={inputClass} />
                </Field>
                <Field label={t("Annual leave days")} hint={t("Days they can still take this year.")}>
                  <input type="number" min="0" value={form.leave_annual} onChange={set('leave_annual')} className={inputClass} />
                </Field>
                <Field label={t("Sick leave days")}>
                  <input type="number" min="0" value={form.leave_sick} onChange={set('leave_sick')} className={inputClass} />
                </Field>
              </div>
            )}

            {current.id === 'contract' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label={t("Joining date")} required hint={t("Used for service length, end-of-service pay and part-month salary.")}>
                  <input
                    required
                    autoFocus
                    type="date"
                    value={form.contract_start || ''}
                    onChange={(e) => setForm({ ...form, contract_start: e.target.value, probation_end: form.probation_end || sixMonthsAfter(e.target.value) })}
                    className={inputClass}
                  />
                </Field>
                <Field label={t("Probation ends")} optional hint={t("Filled in as 6 months after joining. You get a reminder.")}>
                  <input type="date" min={form.contract_start || undefined} value={form.probation_end || ''} onChange={set('probation_end')} className={inputClass} />
                </Field>
                <Field label={t("Contract type")}>
                  <select value={form.contract_type || 'Unlimited'} onChange={set('contract_type')} className={inputClass}>
                    <option value="Unlimited">{t("Unlimited (no end date)")}</option>
                    <option value="Limited">{t("Limited (fixed term)")}</option>
                  </select>
                </Field>
                {form.contract_type === 'Limited' ? (
                  <Field label={t("Contract ends")} required hint={t("Shows on the calendar, with reminders 60 days before.")}>
                    <input required type="date" min={form.contract_start || undefined} value={form.contract_end || ''} onChange={set('contract_end')} className={inputClass} />
                  </Field>
                ) : (
                  <div className="hidden sm:block" />
                )}

                <div className="sm:col-span-2 border-t border-ink-200 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label={t("Basic salary (monthly)")} required hint={t("End-of-service pay is worked out on basic salary only.")}>
                    <MoneyInput required value={form.salary} onChange={set('salary')} />
                  </Field>
                  <Field label={t("Housing allowance")} optional>
                    <MoneyInput value={form.housing_allowance} onChange={set('housing_allowance')} />
                  </Field>
                  <Field label={t("Transport allowance")} optional>
                    <MoneyInput value={form.transport_allowance} onChange={set('transport_allowance')} />
                  </Field>
                  <Field label={t("Other allowance")} optional>
                    <MoneyInput value={form.other_allowance} onChange={set('other_allowance')} />
                  </Field>
                  <div className="sm:col-span-2 flex items-baseline justify-between border-y-2 border-double border-ink-300 py-2.5 px-1">
                    <span className="font-semibold text-ink-700">{t("Total monthly pay")}</span>
                    <span className="font-mono text-base text-ink-900">{formatMoney(MONEY_FIELDS.reduce((sum, key) => sum + (parseFloat(form[key]) || 0), 0))}</span>
                  </div>
                  <Field label={t("Bank IBAN")} optional wide hint={t("Printed on the payslip, for salary transfers.")}>
                    <input placeholder={t("AE07 0331 2345 6789 0123 456")} value={form.iban || ''} onChange={set('iban')} className={`${inputClass} font-mono uppercase`} />
                  </Field>
                  {isUAE() && (
                    <Field label={t("Bank routing code")} optional hint={t("9 digits, from the employee's bank. Needed for the WPS salary file.")}>
                      <input inputMode="numeric" maxLength={9} placeholder="e.g. 203320101" value={form.bank_routing_code || ''} onChange={set('bank_routing_code')} className={`${inputClass} font-mono`} />
                    </Field>
                  )}
                </div>
              </div>
            )}

            {current.id === 'access' && (
              <div className="space-y-4">
                <p className="text-ink-500">{t("Choose what this person can see and do after they sign in. You can change it at any time.")}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label={t("System access level")}>
                  {roleOptions.map((r) => {
                    const info = ROLE_INFO[r.value];
                    const Icon = info.icon;
                    const selected = form.system_role === r.value;
                    return (
                      <button
                        key={r.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setForm({ ...form, system_role: r.value })}
                        className={`relative text-start p-4 rounded-2xl border transition cursor-pointer ${
                          selected ? 'bg-white border-brand-400 ring-4 ring-brand-100 shadow-card' : 'bg-white/60 border-cream-300 hover:border-sand-300 hover:bg-white'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <span className={`p-2 rounded-xl ${selected ? 'bg-brand-600 text-white' : 'bg-cream-200 text-ink-600'}`}>
                            <Icon className="w-4 h-4" />
                          </span>
                          <span className="font-display text-[15px] font-semibold text-ink-900">{r.label}</span>
                          {selected && <Check className="w-4 h-4 text-brand-600 ms-auto" />}
                        </span>
                        <span className="block text-ink-500 mt-2 leading-relaxed">{info.text}</span>
                      </button>
                    );
                  })}
                </div>
                <label className="flex items-center gap-3 p-3.5 rounded-xl bg-white border border-cream-300 cursor-pointer">
                  <input type="checkbox" checked={form.is_activated} onChange={set('is_activated')} className="h-4 w-4 accent-brand-600" />
                  <span>
                    <span className="block font-semibold text-ink-800">{t("Account active")}</span>
                    <span className="block text-[10px] text-ink-400">{t("Untick to block this person from signing in.")}</span>
                  </span>
                </label>
              </div>
            )}

            {current.id === 'documents' && (
              <div className="space-y-4">
                <p className="text-ink-500 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-sand-500" />{' '}{t("These are optional. HR gets a reminder 30 days before any of these documents expires.")}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label={isUAE() ? t("National ID / Emirates ID") : t("National ID")} optional>
                    <input value={form.national_id} onChange={set('national_id')} className={`${inputClass} font-mono`} />
                  </Field>
                  <Field label={t("Visa status")} optional>
                    <input placeholder={t("Employment visa / Citizen")} value={form.visa_status} onChange={set('visa_status')} className={inputClass} />
                  </Field>
                  <Field label={t("Passport number")} optional>
                    <input value={form.passport_number} onChange={set('passport_number')} className={`${inputClass} font-mono uppercase`} />
                  </Field>
                  <Field label={t("Passport expiry")} optional>
                    <input type="date" value={form.passport_expiry || ''} onChange={set('passport_expiry')} className={inputClass} />
                  </Field>
                  <Field label={t("Visa expiry")} optional>
                    <input type="date" value={form.visa_expiry || ''} onChange={set('visa_expiry')} className={inputClass} />
                  </Field>
                  {isUAE() && (
                    <>
                      <Field label={t("Emirates ID expiry")} optional>
                        <input type="date" value={form.emirates_id_expiry || ''} onChange={set('emirates_id_expiry')} className={inputClass} />
                      </Field>
                      <Field label={t("Labour card / person ID")} optional hint={t("14-digit MOHRE number. Needed for the WPS salary file.")}>
                        <input inputMode="numeric" maxLength={14} value={form.labour_card_number || ''} onChange={set('labour_card_number')} className={`${inputClass} font-mono`} />
                      </Field>
                      <Field label={t("Labour card expiry")} optional>
                        <input type="date" value={form.labour_card_expiry || ''} onChange={set('labour_card_expiry')} className={inputClass} />
                      </Field>
                    </>
                  )}
                  <Field label={t("Health insurance expiry")} optional>
                    <input type="date" value={form.insurance_expiry || ''} onChange={set('insurance_expiry')} className={inputClass} />
                  </Field>
                </div>
              </div>
            )}

            {current.id === 'review' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="card p-4">
                  <p className="font-display text-sm font-semibold text-ink-900 mb-1">{t("Person")}</p>
                  <SummaryRow label={t("Name")} value={form.name} />
                  <SummaryRow label={t("Email")} value={form.email} />
                  <SummaryRow label={t("Phone")} value={form.phone} />
                  <SummaryRow label={t("Employee code")} value={form.emp_code.toUpperCase()} />
                  <SummaryRow label={t("Date of birth")} value={form.birth_date} />
                </div>
                <div className="card p-4">
                  <p className="font-display text-sm font-semibold text-ink-900 mb-1">{t("Job")}</p>
                  <SummaryRow label={t("Job title")} value={form.role} />
                  <SummaryRow label={t("Department")} value={form.department} />
                  <SummaryRow label={t("Joined")} value={form.contract_start} />
                  <SummaryRow label={t("Contract")} value={form.contract_type === 'Limited' ? `Limited, ends ${form.contract_end || '?'}` : 'Unlimited'} />
                  <SummaryRow label={t("Basic salary")} value={form.salary !== '' ? formatMoney(form.salary) : ''} />
                  <SummaryRow label={t("Total pay")} value={formatMoney(MONEY_FIELDS.reduce((sum, key) => sum + (parseFloat(form[key]) || 0), 0))} />
                  <SummaryRow label={t("Leave")} value={`${form.leave_annual} annual · ${form.leave_sick} sick`} />
                  <SummaryRow label={t("Access")} value={roleLabel(form.system_role)} />
                </div>
                {isNew && (
                  <label
                    className={`lg:col-span-2 flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition ${
                      sendInviteEmail ? 'bg-sage-50 border-sage-200' : 'bg-white border-cream-300'
                    }`}
                  >
                    <input type="checkbox" checked={sendInviteEmail} onChange={(e) => setSendInviteEmail(e.target.checked)} className="h-4 w-4 mt-0.5 accent-sage-600" />
                    <span>
                      <span className="flex items-center gap-2 font-semibold text-ink-900">
                        <Mail className="w-4 h-4 text-sage-600" />{' '}{t("Send a welcome invitation to")}{' '}{form.email || t("their email")}
                      </span>
                      <span className="block text-ink-500 mt-1">{t("They get an email with a link to choose their own password and sign in. You can also send it later from the team directory.")}</span>
                    </span>
                  </label>
                )}
              </div>
            )}
          </div>

          <footer className="flex items-center justify-between gap-2 px-6 sm:px-8 py-4 border-t border-cream-300 bg-cream-100/60">
            {isNew ? (
              <button type="button" onClick={() => (step ? setStep(step - 1) : onClose())} className={buttonClass.ghost}>
                {step ? (
                  <>
                    <ChevronLeft className="w-4 h-4" />{' '}{t("Back")}
                  </>
                ) : (
                  t("Cancel")
                )}
              </button>
            ) : (
              <div className="flex items-center gap-1">
                <button type="button" onClick={onClose} className={buttonClass.ghost}>
                  {t("Cancel")}
                </button>
                {canRemove && (
                  <button type="button" onClick={() => setConfirmRemove(true)} className={`${buttonClass.ghost} !text-brand-700 hover:!bg-brand-50`}>
                    <Trash2 className="w-4 h-4" />{' '}{t("Remove member")}
                  </button>
                )}
              </div>
            )}
            <div className="flex gap-2">
              {!isNew && !isLast && (
                <button type="button" onClick={() => goTo(step + 1)} className={buttonClass.secondary}>
                  {t("Next section")}{' '}<ChevronRight className="w-4 h-4" />
                </button>
              )}
              <button type="submit" disabled={busy} className={buttonClass.primary}>
                {busy ? t("Saving...") : !isNew ? t("Save changes") : isLast ? (sendInviteEmail ? t("Add & send invite") : t("Add member")) : (
                  <>
                    {t("Continue")}{' '}<ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </footer>

          {confirmRemove && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-ink-950/45 p-4">
              <div role="alertdialog" aria-label={t("Remove {v0}", { v0: employee.name })} className="w-full max-w-md bg-cream-50 border border-ink-300 rounded-md shadow-paper p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <span className="p-2.5 rounded-xl bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100">
                    <UserX className="w-5 h-5" />
                  </span>
                  <div>
                    <h4 className="font-display text-lg font-semibold text-ink-900">{t("Remove")}{' '}{employee.name}?</h4>
                    <p className="text-ink-500 mt-1 leading-relaxed">
                      {t("This permanently deletes their employee record. It cannot be undone.")}
                    </p>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-sand-50 border border-sand-200 text-sand-800 leading-relaxed">
                  <strong>{t("Tip:")}</strong>{' '}{t("if they left the company,")}{' '}<strong>{t("Deactivate")}</strong>{' '}{t("is usually better: they can't sign in and disappear from counts, but their attendance and documents stay on file.")}
                </div>
                {employee.user_id && (
                  <p className="text-ink-500">{t("Their login stays in Supabase until you also delete it under Authentication → Users.")}</p>
                )}
                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  <button type="button" onClick={() => setConfirmRemove(false)} className={buttonClass.ghost}>
                    {t("Keep")}
                  </button>
                  {employee.is_activated !== false && (
                    <button type="button" disabled={busy} onClick={deactivate} className={buttonClass.secondary}>
                      {t("Deactivate instead")}
                    </button>
                  )}
                  <button type="button" disabled={busy} onClick={remove} className={`${buttonClass.primary}`}>
                    <Trash2 className="w-4 h-4" /> {busy ? t("Removing...") : t("Remove permanently")}
                  </button>
                </div>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
