import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { currency, DOC_TYPES, LEAVE_INFO, LEAVE_TYPES, REQUEST_CATEGORIES } from '../lib/config';
import { daysInclusive, getLocalDateString } from '../lib/dates';
import { countWorkingDays } from '../lib/workCalendar';
import { useWorkCalendar } from '../lib/useWorkCalendar';
import { useToast } from '../components/toastContext';
import { Field, Modal, ModalFooter, inputClass } from '../components/ui';
import { t } from '../i18n';

const balanceFor = (profile, type) => {
  if (type === 'Annual Leave') return Number(profile.leave_annual ?? 0);
  if (type === 'Sick Leave') return Number(profile.leave_sick ?? 0);
  return null; // unpaid leave has no balance
};

export function LeaveRequestModal({ profile, onClose, onSubmitted }) {
  const showToast = useToast();
  const [form, setForm] = useState({ type: 'Annual Leave', start_date: '', end_date: '', reason: '' });
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  // Only working days count: the weekend and public holidays are skipped.
  const { weekend, holidaySet } = useWorkCalendar();
  const calendarDays = daysInclusive(form.start_date, form.end_date);
  const days = calendarDays ? countWorkingDays(form.start_date, form.end_date, weekend, holidaySet) : 0;
  const balance = balanceFor(profile, form.type);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.start_date > form.end_date) return showToast(t("End date cannot be before the start date."), 'error');
    if (days === 0) return showToast(t("Those dates are all weekend or public holidays, so no leave is needed."), 'error');
    if (balance !== null && days > balance) {
      return showToast(t("You only have {v0} day(s) of {v1} left.", { v0: balance, v1: form.type.toLowerCase() }), 'error');
    }
    setBusy(true);
    const { error } = await supabase.from('leave_requests').insert([
      {
        employee_id: profile.id,
        employee_name: profile.name,
        department: profile.department,
        type: form.type,
        days,
        start_date: form.start_date,
        end_date: form.end_date,
        reason: form.reason.trim(),
        status: 'Pending'
      }
    ]);
    setBusy(false);
    if (error) return showToast(error.message, 'error');
    showToast(t("Leave request sent to HR"));
    onSubmitted();
    onClose();
  };

  return (
    <Modal title={t("Request time off")} onClose={onClose} size="sm">
      <form onSubmit={handleSubmit} className="space-y-3">
        <Field label={t("Leave type")}>
          <select value={form.type} onChange={set('type')} className={inputClass}>
            {LEAVE_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(type)}
                {type === 'Unpaid Leave' || type === 'Hajj Leave' ? ` (${t('unpaid')})` : ''}
              </option>
            ))}
          </select>
          {LEAVE_INFO[form.type] && <p className="mt-1.5 text-[11px] text-ink-500 leading-relaxed">{t(LEAVE_INFO[form.type])}</p>}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("Start date")}>
            <input required type="date" min={getLocalDateString()} value={form.start_date} onChange={set('start_date')} className={inputClass} />
          </Field>
          <Field label={t("End date")}>
            <input required type="date" min={form.start_date || getLocalDateString()} value={form.end_date} onChange={set('end_date')} className={inputClass} />
          </Field>
        </div>
        <p className="text-ink-500">
          {calendarDays > 0 ? (
            <>
              <strong className="text-ink-800">{days}</strong>{' '}{t("working day(s) requested")}
              {calendarDays > days && <> ({calendarDays - days}{' '}{t("weekend or holiday day(s) not counted)")}</>}
              {balance !== null && <> • {balance}{' '}{t("day(s) available")}</>}
            </>
          ) : (
            t("Pick your dates to see how many days this is.")
          )}
        </p>
        <Field label={t("Reason")}>
          <textarea
            required
            rows="3"
            value={form.reason}
            onChange={set('reason')}
            placeholder={t("Family vacation, medical appointment...")}
            className={`${inputClass} resize-none`}
          />
        </Field>
        <ModalFooter onCancel={onClose} submitLabel={t("Send to HR")} busy={busy} />
      </form>
    </Modal>
  );
}

export function GeneralRequestModal({ profile, onClose, onSubmitted }) {
  const showToast = useToast();
  const [form, setForm] = useState({ category: REQUEST_CATEGORIES[0], amount: '', details: '' });
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (Number.isNaN(amount) || amount <= 0) return showToast(t("Please enter a valid amount."), 'error');
    setBusy(true);
    const { error } = await supabase.from('general_requests').insert([
      {
        employee_id: profile.id,
        employee_name: profile.name,
        category: form.category,
        amount,
        details: form.details.trim(),
        status: 'Pending'
      }
    ]);
    setBusy(false);
    if (error) return showToast(error.message, 'error');
    showToast(t("Request sent to HR"));
    onSubmitted();
    onClose();
  };

  return (
    <Modal title={t("Salary advance / loan request")} onClose={onClose} size="sm">
      <form onSubmit={handleSubmit} className="space-y-3">
        <Field label={t("Category")}>
          <select value={form.category} onChange={set('category')} className={inputClass}>
            {REQUEST_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(c)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={`${t('Amount')} (${currency()})`}>
          <input required type="number" min="1" step="any" placeholder="e.g. 5000" value={form.amount} onChange={set('amount')} className={`${inputClass} font-mono`} />
        </Field>
        <Field label={t("Purpose & repayment plan")}>
          <textarea required rows="3" value={form.details} onChange={set('details')} placeholder={t("Why you need it and how you'd like to repay...")} className={`${inputClass} resize-none`} />
        </Field>
        <ModalFooter onCancel={onClose} submitLabel={t("Send request")} busy={busy} />
      </form>
    </Modal>
  );
}

export function DocumentRequestModal({ profile, onClose, onSubmitted }) {
  const showToast = useToast();
  const [form, setForm] = useState({
    doc_type: DOC_TYPES[0],
    addressed_to: 'To Whom It May Concern',
    bank_name: '',
    iban_number: '',
    purpose: ''
  });
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const isTransfer = form.doc_type === 'Salary Transfer Letter';
  const isNoc = form.doc_type === 'No Objection Certificate (NOC)';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.from('official_documents').insert([
      {
        employee_id: profile.id,
        employee_name: profile.name,
        doc_type: form.doc_type,
        addressed_to: form.addressed_to.trim() || 'To Whom It May Concern',
        bank_name: isTransfer ? form.bank_name.trim() : null,
        iban_number: isTransfer ? form.iban_number.replace(/\s+/g, '').toUpperCase() : null,
        purpose: isNoc ? form.purpose.trim() : null,
        status: 'Pending'
      }
    ]);
    setBusy(false);
    if (error) return showToast(error.message, 'error');
    showToast(t("{v0} requested from HR", { v0: form.doc_type }));
    onSubmitted();
    onClose();
  };

  return (
    <Modal title={t("Request an official document")} onClose={onClose} size="sm">
      <form onSubmit={handleSubmit} className="space-y-3">
        <Field label={t("Document type")}>
          <select value={form.doc_type} onChange={set('doc_type')} className={inputClass}>
            {DOC_TYPES.map((d) => (
              <option key={d} value={d}>
                {t(d)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("Addressed to")} hint={t("Bank, embassy, government department...")}>
          <input required value={form.addressed_to} onChange={set('addressed_to')} className={inputClass} />
        </Field>
        {isTransfer && (
          <>
            <Field label={t("Bank name")}>
              <input required value={form.bank_name} onChange={set('bank_name')} placeholder={t("e.g. Emirates NBD")} className={inputClass} />
            </Field>
            <Field label={t("Your IBAN")}>
              <input
                required
                value={form.iban_number}
                onChange={set('iban_number')}
                pattern="[A-Za-z]{2}[0-9A-Za-z\s]{13,32}"
                title={t("IBAN starts with a 2-letter country code, e.g. AE07 0331 2345 6789 0123 456")}
                placeholder={t("AE07 0331 2345 6789 0123 456")}
                className={`${inputClass} font-mono uppercase`}
              />
            </Field>
          </>
        )}
        {isNoc && (
          <Field label={t("Purpose")}>
            <input required value={form.purpose} onChange={set('purpose')} placeholder={t("e.g. Applying for a Schengen visa")} className={inputClass} />
          </Field>
        )}
        <ModalFooter onCancel={onClose} submitLabel={t("Send to HR")} busy={busy} />
      </form>
    </Modal>
  );
}
