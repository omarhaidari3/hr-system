import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { CURRENCY, DOC_TYPES, LEAVE_TYPES, REQUEST_CATEGORIES } from '../lib/config';
import { daysInclusive, getLocalDateString } from '../lib/dates';
import { countWorkingDays } from '../lib/workCalendar';
import { useWorkCalendar } from '../lib/useWorkCalendar';
import { useToast } from '../components/toastContext';
import { Field, Modal, ModalFooter, inputClass } from '../components/ui';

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
    if (form.start_date > form.end_date) return showToast('End date cannot be before the start date.', 'error');
    if (days === 0) return showToast('Those dates are all weekend or public holidays, so no leave is needed.', 'error');
    if (balance !== null && days > balance) {
      return showToast(`You only have ${balance} day(s) of ${form.type.toLowerCase()} left.`, 'error');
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
    showToast('Leave request sent to HR');
    onSubmitted();
    onClose();
  };

  return (
    <Modal title="Request time off" onClose={onClose} size="sm">
      <form onSubmit={handleSubmit} className="space-y-3">
        <Field label="Leave type">
          <select value={form.type} onChange={set('type')} className={inputClass}>
            {LEAVE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
                {t === 'Unpaid Leave' ? ' (deducted from salary)' : ''}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start date">
            <input required type="date" min={getLocalDateString()} value={form.start_date} onChange={set('start_date')} className={inputClass} />
          </Field>
          <Field label="End date">
            <input required type="date" min={form.start_date || getLocalDateString()} value={form.end_date} onChange={set('end_date')} className={inputClass} />
          </Field>
        </div>
        <p className="text-ink-500">
          {calendarDays > 0 ? (
            <>
              <strong className="text-ink-800">{days}</strong> working day(s) requested
              {calendarDays > days && <> ({calendarDays - days} weekend or holiday day(s) not counted)</>}
              {balance !== null && <> • {balance} day(s) available</>}
            </>
          ) : (
            'Pick your dates to see how many days this is.'
          )}
        </p>
        <Field label="Reason">
          <textarea
            required
            rows="3"
            value={form.reason}
            onChange={set('reason')}
            placeholder="Family vacation, medical appointment..."
            className={`${inputClass} resize-none`}
          />
        </Field>
        <ModalFooter onCancel={onClose} submitLabel="Send to HR" busy={busy} />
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
    if (Number.isNaN(amount) || amount <= 0) return showToast('Please enter a valid amount.', 'error');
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
    showToast('Request sent to HR');
    onSubmitted();
    onClose();
  };

  return (
    <Modal title="Salary advance / loan request" onClose={onClose} size="sm">
      <form onSubmit={handleSubmit} className="space-y-3">
        <Field label="Category">
          <select value={form.category} onChange={set('category')} className={inputClass}>
            {REQUEST_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label={`Amount (${CURRENCY})`}>
          <input required type="number" min="1" step="any" placeholder="e.g. 5000" value={form.amount} onChange={set('amount')} className={`${inputClass} font-mono`} />
        </Field>
        <Field label="Purpose & repayment plan">
          <textarea required rows="3" value={form.details} onChange={set('details')} placeholder="Why you need it and how you'd like to repay..." className={`${inputClass} resize-none`} />
        </Field>
        <ModalFooter onCancel={onClose} submitLabel="Send request" busy={busy} />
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
    showToast(`${form.doc_type} requested from HR`);
    onSubmitted();
    onClose();
  };

  return (
    <Modal title="Request an official document" onClose={onClose} size="sm">
      <form onSubmit={handleSubmit} className="space-y-3">
        <Field label="Document type">
          <select value={form.doc_type} onChange={set('doc_type')} className={inputClass}>
            {DOC_TYPES.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </Field>
        <Field label="Addressed to" hint="Bank, embassy, government department...">
          <input required value={form.addressed_to} onChange={set('addressed_to')} className={inputClass} />
        </Field>
        {isTransfer && (
          <>
            <Field label="Bank name">
              <input required value={form.bank_name} onChange={set('bank_name')} placeholder="e.g. Emirates NBD" className={inputClass} />
            </Field>
            <Field label="Your IBAN">
              <input
                required
                value={form.iban_number}
                onChange={set('iban_number')}
                pattern="[A-Za-z]{2}[0-9A-Za-z\s]{13,32}"
                title="IBAN starts with a 2-letter country code, e.g. AE07 0331 2345 6789 0123 456"
                placeholder="AE07 0331 2345 6789 0123 456"
                className={`${inputClass} font-mono uppercase`}
              />
            </Field>
          </>
        )}
        {isNoc && (
          <Field label="Purpose">
            <input required value={form.purpose} onChange={set('purpose')} placeholder="e.g. Applying for a Schengen visa" className={inputClass} />
          </Field>
        )}
        <ModalFooter onCancel={onClose} submitLabel="Send to HR" busy={busy} />
      </form>
    </Modal>
  );
}
