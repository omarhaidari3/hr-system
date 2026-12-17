import { useState } from 'react';
import { Check, Printer, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { COMPANY, DOC_TYPES } from '../../lib/config';
import { formatDate } from '../../lib/dates';
import { useToast } from '../../components/toastContext';
import OfficialLetter from '../../components/OfficialLetter';
import { EmptyRow, Field, Modal, StatusBadge, inputClass, tableClass, theadRowClass } from '../../components/ui';
import { notifyEmployee } from '../useManagementData';
import { t } from '../../i18n';

const makeRefNumber = (empCode) => {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${COMPANY.refPrefix || 'REF'}-${empCode || 'DOC'}-${date}-${suffix}`;
};

function ReviewModal({ doc, employee, onClose }) {
  const showToast = useToast();
  const isPending = doc.status === 'Pending';
  const [draft, setDraft] = useState({
    doc_type: doc.doc_type,
    addressed_to: doc.addressed_to || 'To Whom It May Concern',
    bank_name: doc.bank_name || '',
    iban_number: doc.iban_number || '',
    purpose: doc.purpose || ''
  });
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setDraft({ ...draft, [key]: e.target.value });

  const decide = async (status) => {
    setBusy(true);
    // Save only the fields that belong to this document type (empty ones stay empty).
    const fields = {
      doc_type: draft.doc_type,
      addressed_to: draft.addressed_to.trim() || 'To Whom It May Concern',
      bank_name: draft.doc_type === 'Salary Transfer Letter' ? draft.bank_name.trim() || null : null,
      iban_number: draft.doc_type === 'Salary Transfer Letter' ? draft.iban_number.replace(/\s+/g, '').toUpperCase() || null : null,
      purpose: draft.doc_type === 'No Objection Certificate (NOC)' ? draft.purpose.trim() || null : null
    };
    const changes =
      status === 'Approved'
        ? { ...fields, status, approved_at: new Date().toISOString(), ref_number: makeRefNumber(employee?.emp_code) }
        : { status };
    const { error } = await supabase.from('official_documents').update(changes).eq('id', doc.id).eq('status', 'Pending');
    if (error) {
      setBusy(false);
      return showToast(error.message, 'error');
    }
    await notifyEmployee(
      doc.employee_id,
      status === 'Approved' ? 'Document ready' : 'Document request declined',
      status === 'Approved'
        ? `Your ${draft.doc_type} has been approved. You can print it from your workspace.`
        : `Your ${doc.doc_type} request was declined. Please contact HR for details.`
    );
    showToast(status === 'Approved' ? t("{v0} issued to {v1}", { v0: draft.doc_type, v1: doc.employee_name }) : t("Request declined"));
    onClose();
  };

  return (
    <Modal
      title={isPending ? t("Review & issue document") : doc.doc_type}
      subtitle={t("For {v0}", { v0: doc.employee_name })}
      onClose={onClose}
      size="xl"
      actions={
        <button onClick={() => window.print()} className="px-3.5 py-2 bg-cream-100 hover:bg-ink-200 text-ink-800 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer">
          <Printer className="w-4 h-4" />{' '}{t("Print")}
        </button>
      }
    >
      {!employee && (
        <p className="p-3 rounded-xl bg-sand-50 border border-sand-200 text-sand-800">
          {t("This employee's record was not found, so salary and job details are missing from the letter.")}
        </p>
      )}

      {isPending && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-cream-50 border border-cream-300 rounded-2xl">
          <Field label={t("Document type")}>
            <select value={draft.doc_type} onChange={set('doc_type')} className={inputClass}>
              {DOC_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(type)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("Addressed to")}>
            <input value={draft.addressed_to} onChange={set('addressed_to')} className={inputClass} />
          </Field>
          {draft.doc_type === 'Salary Transfer Letter' && (
            <>
              <Field label={t("Bank name")}>
                <input value={draft.bank_name} onChange={set('bank_name')} className={inputClass} />
              </Field>
              <Field label={t("IBAN")}>
                <input value={draft.iban_number} onChange={set('iban_number')} className={`${inputClass} font-mono uppercase`} />
              </Field>
            </>
          )}
          {draft.doc_type === 'No Objection Certificate (NOC)' && (
            <Field label={t("Purpose")}>
              <input value={draft.purpose} onChange={set('purpose')} className={inputClass} />
            </Field>
          )}
        </div>
      )}

      <OfficialLetter doc={isPending ? { ...doc, ...draft } : doc} employee={employee} />

      {isPending && (
        <div className="flex justify-end gap-2 pt-2">
          <button
            disabled={busy}
            onClick={() => decide('Declined')}
            className="px-4 py-2 bg-white border border-danger-200 text-danger-700 hover:bg-danger-50 rounded-xl font-bold flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <X className="w-4 h-4" />{' '}{t("Decline")}
          </button>
          <button
            disabled={busy}
            onClick={() => decide('Approved')}
            className="px-4 py-2 bg-sage-600 hover:bg-sage-700 text-white rounded-xl font-bold flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Check className="w-4 h-4" />{' '}{t("Approve & send to employee")}
          </button>
        </div>
      )}
    </Modal>
  );
}

export default function DocumentsTab({ data }) {
  const [filter, setFilter] = useState('pending');
  const [reviewing, setReviewing] = useState(null);
  const { officialDocs, employeesById } = data;

  const pendingCount = officialDocs.filter((d) => d.status === 'Pending').length;
  const rows = officialDocs.filter((d) => (filter === 'pending' ? d.status === 'Pending' : d.status !== 'Pending'));

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-cream-300 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-sm">
        <div>
          <h3 className="font-display font-semibold text-[15px] text-ink-900">{t("Official documents")}</h3>
          <p className="text-xs text-ink-400">{t("Review, edit and issue letters requested by employees")}</p>
        </div>
        <div className="inline-flex items-center gap-1 bg-cream-200/70 p-1 rounded-xl ring-1 ring-inset ring-cream-300">
          {[
            ['pending', t("Pending ({v0})", { v0: pendingCount })],
            ['history', t("Issued & declined ({v0})", { v0: officialDocs.length - pendingCount })]
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${filter === id ? 'bg-white text-ink-900 shadow-sm ring-1 ring-cream-300' : 'text-ink-500 hover:text-ink-800'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="card overflow-x-auto text-xs">
        <table className={tableClass}>
          <thead>
            <tr className={theadRowClass}>
              <th className="p-3.5">{t("Employee")}</th>
              <th className="p-3.5">{t("Document")}</th>
              <th className="p-3.5">{t("Addressed to")}</th>
              <th className="p-3.5">{t("Status")}</th>
              <th className="p-3.5">{t("Requested")}</th>
              <th className="p-3.5 text-end">{t("Action")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-300">
            {rows.length === 0 ? (
              <EmptyRow colSpan={6}>{filter === 'pending' ? t("No requests waiting.") : t("Nothing issued yet.")}</EmptyRow>
            ) : (
              rows.map((doc) => (
                <tr key={doc.id} className="hover:bg-cream-50">
                  <td className="p-3.5 font-bold text-ink-900">{doc.employee_name}</td>
                  <td className="p-3.5 text-brand-600 font-semibold">{t(doc.doc_type)}</td>
                  <td className="p-3.5">{doc.addressed_to}</td>
                  <td className="p-3.5">
                    <StatusBadge status={doc.status} />
                  </td>
                  <td className="p-3.5 text-ink-400 font-mono">{formatDate(doc.created_at)}</td>
                  <td className="p-3.5 text-end">
                    <button onClick={() => setReviewing(doc)} className="px-3 py-1.5 rounded-lg font-semibold text-white bg-brand-600 hover:bg-brand-700 shadow-sm transition cursor-pointer">
                      {doc.status === 'Pending' ? t("Review") : t("View & print")}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {reviewing && <ReviewModal doc={reviewing} employee={employeesById.get(String(reviewing.employee_id))} onClose={() => setReviewing(null)} />}
    </div>
  );
}
