import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { COMPANY, formatMoney } from '../lib/config';
import { periodLabel } from '../lib/workCalendar';
import { buildSif, companyProblems } from '../lib/wps';
import { useToast } from '../components/toastContext';
import { Field, Modal, inputClass } from '../components/ui';
import { buttonClass } from '../components/styles';
import { t } from '../i18n';

// Download this month's WPS salary file (.SIF) for the bank.
export default function WpsModal({ rows, period, canEdit, onEditEmployee, onClose }) {
  const showToast = useToast();
  const [settings, setSettings] = useState(null);
  const [form, setForm] = useState({ mohre_establishment_id: '', employer_routing_code: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    supabase
      .from('company_settings')
      .select('*')
      .maybeSingle()
      .then(({ data }) => {
        if (!alive) return;
        setSettings(data || {});
        setForm({ mohre_establishment_id: data?.mohre_establishment_id || '', employer_routing_code: data?.employer_routing_code || '' });
      });
    return () => {
      alive = false;
    };
  }, []);

  const saveCompany = async (e) => {
    e.preventDefault();
    setSaving(true);
    const values = { mohre_establishment_id: form.mohre_establishment_id.replace(/\D/g, ''), employer_routing_code: form.employer_routing_code.replace(/\D/g, '') };
    const { error } = await supabase.from('company_settings').update(values).eq('company_id', COMPANY.id);
    setSaving(false);
    if (error) return showToast(error.message, 'error');
    setSettings({ ...settings, ...values });
    showToast(t("Company WPS details saved"));
  };

  if (!settings) {
    return (
      <Modal title={t("WPS salary file")} onClose={onClose} size="md">
        <p className="text-ink-500 text-xs">{t("Loading…")}</p>
      </Modal>
    );
  }

  const company = companyProblems(settings);
  const file = buildSif(rows, settings, period);
  const ready = company.length === 0 && file.count > 0;

  const download = () => {
    const now = buildSif(rows, settings, period, new Date());
    const url = URL.createObjectURL(new Blob([now.content], { type: 'text/plain' }));
    Object.assign(document.createElement('a'), { href: url, download: now.fileName }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t("WPS file for {v0} {v1} downloaded", { v0: now.count, v1: now.count === 1 ? 'person' : 'people' }));
  };

  return (
    <Modal title={t("WPS salary file")} subtitle={t("{v0} · for your bank or exchange house", { v0: periodLabel(period) })} onClose={onClose} size="md">
      <div className="space-y-4 text-xs">
        <p className="text-ink-600 leading-relaxed">
          {t("This makes the")}{' '}<strong>{t(".SIF")}</strong>{' '}{t("file that UAE banks need to pay salaries through the Wage Protection System. Upload it in your bank's WPS portal. Banks differ a little, so check the first file with your bank.")}
        </p>

        <form onSubmit={saveCompany} className="card p-4 space-y-3">
          <p className="font-display text-sm font-semibold text-ink-900">{t("Company details")}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={t("MOHRE establishment ID")} hint={t("13 digits, from your MOHRE establishment card.")}>
              <input
                inputMode="numeric"
                maxLength={13}
                disabled={!canEdit}
                value={form.mohre_establishment_id}
                onChange={(e) => setForm({ ...form, mohre_establishment_id: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </Field>
            <Field label={t("Company bank routing code")} hint={t("9 digits, from the bank that pays the salaries.")}>
              <input
                inputMode="numeric"
                maxLength={9}
                disabled={!canEdit}
                value={form.employer_routing_code}
                onChange={(e) => setForm({ ...form, employer_routing_code: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </Field>
          </div>
          {canEdit && (
            <button type="submit" disabled={saving} className={`${buttonClass.secondary} text-xs`}>
              {saving ? t("Saving…") : t("Save company details")}
            </button>
          )}
        </form>

        {company.length > 0 && (
          <p className="flex items-start gap-2 text-brand-800">
            <AlertTriangle className="w-4 h-4 shrink-0" />{' '}{t("Add the company's")}{' '}{company.join(t(' and '))}{t(", then save.")}
          </p>
        )}

        {file.skipped.length > 0 && (
          <div className="card border-s-4 !border-s-sand-500 p-4 space-y-2">
            <p className="font-semibold text-ink-900">
              {file.skipped.length} {file.skipped.length === 1 ? 'person is' : t("people are")}{' '}{t("left out until their details are added:")}
            </p>
            <ul className="space-y-1.5">
              {file.skipped.map(({ emp, problems }) => (
                <li key={emp.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-ink-800">{emp.name}</span>
                  <span className="text-ink-500">{t("missing")}{' '}{problems.join(', ')}</span>
                  {canEdit && onEditEmployee && (
                    <button type="button" onClick={() => onEditEmployee(emp)} className="text-brand-700 font-semibold underline underline-offset-2 cursor-pointer">
                      {t("Edit")}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cream-300 pt-4">
          <p className="flex items-center gap-2 text-ink-700">
            {ready && <CheckCircle2 className="w-4 h-4 text-sage-600" />}
            <span>
              <strong>{file.count}</strong> {file.count === 1 ? 'person' : 'people'}{' '}{t("· total")}{' '}<strong className="font-mono">{formatMoney(file.total.toFixed(2))}</strong>
            </span>
          </p>
          <button type="button" onClick={download} disabled={!ready} className={`${buttonClass.primary} text-xs`}>
            <Download className="w-4 h-4" />{' '}{t("Download .SIF file")}
          </button>
        </div>
      </div>
    </Modal>
  );
}
