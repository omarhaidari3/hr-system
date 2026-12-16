import { useRef, useState } from 'react';
import { Check, FileSignature, ImagePlus, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { COMPANY } from '../../lib/config';
import { PAPER_BUCKET, PAPER_LAYOUTS, paperSettings, useCompanyFile } from '../../lib/paper';
import { useToast } from '../../components/toastContext';
import { Card, Field, inputClass } from '../../components/ui';
import { buttonClass } from '../../components/styles';
import Payslip from '../../components/Payslip';
import { t } from '../../i18n';

const MAX_MB = 2;

// A made-up payslip to preview the paper design.
const SAMPLE_SLIP = {
  period: new Date().toISOString().slice(0, 7),
  employee_name: 'Sample Employee',
  emp_code: 'EMP-001',
  job_title: 'Accountant',
  department: 'Finance',
  working_days: 22,
  iban: 'AE07 0331 2345 6789 0123 456',
  gross: 12000,
  deductions: 500,
  net: 11500,
  created_at: new Date().toISOString(),
  lines: [
    { type: 'earning', label: 'Basic salary', amount: 8000 },
    { type: 'earning', label: 'Housing allowance', amount: 3000 },
    { type: 'earning', label: 'Transport allowance', amount: 1000 },
    { type: 'deduction', label: 'Advance repayment', amount: 500 }
  ]
};

// Signature, stamp, layout and footer of every payslip, letter and receipt.
export default function PapersCard({ papers, onChange }) {
  const set = (key, value) => onChange((current) => ({ ...current, [key]: value }));

  return (
    <Card title={t("Payslips, letters and receipts")} icon={<FileSignature className="w-4 h-4" />}>
      <div className="space-y-6">
        <div className="space-y-2">
          <span className="text-ink-600 font-semibold block">{t("Layout")}</span>
          <div className="flex flex-wrap gap-2">
            {PAPER_LAYOUTS.map((l) => (
              <button
                key={l.id}
                type="button"
                aria-pressed={papers.layout === l.id}
                onClick={() => set('layout', l.id)}
                className={`relative w-[96px] flex flex-col items-center gap-1.5 p-2 rounded-lg border bg-cream-50 cursor-pointer ${
                  papers.layout === l.id ? 'border-brand-600 ring-1 ring-brand-600' : 'border-ink-200 hover:border-ink-400'
                }`}
              >
                <LayoutThumb layout={l.id} />
                <span className={`text-[10px] ${papers.layout === l.id ? 'text-brand-700 font-semibold' : 'text-ink-600'}`}>{t(l.label)}</span>
                {papers.layout === l.id && (
                  <span className="absolute -top-1.5 -end-1.5 h-4 w-4 rounded-full bg-brand-600 text-white flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("Signed by (name)")}>
            <input className={inputClass} value={papers.signer_name} maxLength={80} placeholder={t("e.g. Ahmed Al Mansouri")} onChange={(e) => set('signer_name', e.target.value)} />
          </Field>
          <Field label={t("Job title")}>
            <input className={inputClass} value={papers.signer_title} maxLength={80} placeholder={t("e.g. General Manager")} onChange={(e) => set('signer_title', e.target.value)} />
          </Field>
          <ImagePicker label={t("Signature")} hint={t("A photo or scan of the signature on white paper.")} kind="signature" path={papers.signature_path} field="signature_path" onChange={(p) => set('signature_path', p)} />
          <ImagePicker label={t("Company stamp")} hint={t("A scan of your official stamp, ideally on a see-through (PNG) background.")} kind="stamp" path={papers.stamp_path} field="stamp_path" onChange={(p) => set('stamp_path', p)} />
          <div className="sm:col-span-2">
            <Field label={t("Note at the bottom of every paper (optional)")}>
              <textarea
                className={`${inputClass} min-h-[64px]`}
                value={papers.footer}
                maxLength={300}
                placeholder={t("e.g. P.O. Box 12345, Dubai · +971 4 000 0000 · www.yourcompany.ae")}
                onChange={(e) => set('footer', e.target.value)}
              />
            </Field>
          </div>
        </div>
        <p className="text-[10px] text-ink-400">
          {t("The signature and stamp appear only on issued payslips, approved letters and approved advance or loan receipts. Only your company's staff can open them.")}
        </p>

        <div className="space-y-2">
          <span className="text-ink-600 font-semibold block">{t("Preview")}</span>
          <div className="rounded-lg border border-ink-200 bg-cream-200 p-3 overflow-hidden">
            <div className="origin-top-left scale-[0.62] w-[161%] -mb-[38%] pointer-events-none select-none">
              <Payslip slip={SAMPLE_SLIP} settings={papers} />
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

// Signature and stamp are saved the moment they are uploaded or removed (no need
// to press Save), so they are on every paper from then on.
async function saveFile(field, path) {
  const documents = { ...paperSettings(COMPANY.documents), [field]: path };
  const { error } = await supabase.from('companies').update({ documents }).eq('id', COMPANY.id);
  if (!error) COMPANY.documents = documents;
  return error;
}

function ImagePicker({ label, hint, kind, field, path, onChange }) {
  const showToast = useToast();
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const url = useCompanyFile(path);

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (fileRef.current) fileRef.current.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return showToast(t("Use a PNG, JPG or WebP image."), 'error');
    if (file.size > MAX_MB * 1024 * 1024) return showToast(t("Files must be under {v0} MB.", { v0: MAX_MB }), 'error');
    setBusy(true);
    const ext = file.type.split('/')[1].replace('jpeg', 'jpg');
    const newPath = `${COMPANY.id}/${kind}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from(PAPER_BUCKET).upload(newPath, file, { contentType: file.type });
    if (error) {
      setBusy(false);
      return showToast(error.message, 'error');
    }
    const saveError = await saveFile(field, newPath);
    setBusy(false);
    if (saveError) return showToast(saveError.message, 'error');
    onChange(newPath);
    showToast(t("Saved. It is added automatically to every payslip, letter and receipt."));
  };

  const remove = async () => {
    setBusy(true);
    const error = await saveFile(field, '');
    setBusy(false);
    if (error) return showToast(error.message, 'error');
    onChange('');
    showToast(t("Removed"));
  };

  return (
    <div className="space-y-1.5">
      <span className="text-ink-600 font-semibold block">{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        <div className="h-16 w-24 rounded-md border border-dashed border-ink-300 bg-white flex items-center justify-center overflow-hidden shrink-0">
          {url ? <img src={url} alt="" className="max-h-full max-w-full object-contain" /> : <ImagePlus className="w-5 h-5 text-ink-300" />}
        </div>
        <div className="space-y-1">
          <input type="file" accept="image/png,image/jpeg,image/webp" ref={fileRef} onChange={upload} className="hidden" />
          <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className={`${buttonClass.secondary} text-xs !py-1.5`}>
            {busy ? t("Uploading...") : path ? t("Change") : t("Upload")}
          </button>
          {path && (
            <button type="button" disabled={busy} onClick={remove} className="flex items-center gap-1 text-[11px] text-ink-500 hover:text-brand-700 cursor-pointer">
              <Trash2 className="w-3 h-3" /> {t("Remove")}
            </button>
          )}
        </div>
      </div>
      {path && url && <p className="text-[10px] text-sage-700 flex items-center gap-1"><Check className="w-3 h-3" /> {t("Saved")}</p>}
      <p className="text-[10px] text-ink-400">{hint}</p>
    </div>
  );
}

// Tiny drawing of each layout.
function LayoutThumb({ layout }) {
  return (
    <span className="relative block h-16 w-14 bg-white border border-ink-300 overflow-hidden" style={{ borderRadius: layout === 'modern' ? 6 : layout === 'minimal' ? 0 : 3 }}>
      {layout === 'classic' && <span className="absolute inset-x-0 top-0 h-1 bg-brand-700" />}
      {layout === 'modern' && <span className="absolute inset-x-0 top-0 h-4 bg-brand-700" />}
      <span className={`absolute start-1.5 top-2 h-1.5 w-6 rounded-sm ${layout === 'modern' ? 'bg-white' : layout === 'minimal' ? 'bg-ink-500' : 'bg-brand-800'}`} />
      <span className={`absolute inset-x-1.5 top-6 h-px ${layout === 'classic' ? 'bg-ink-800 h-0.5' : 'bg-ink-300'}`} />
      <span className="absolute start-1.5 end-1.5 top-8 h-0.5 bg-ink-200" />
      <span className="absolute start-1.5 end-3 top-10 h-0.5 bg-ink-200" />
      <span className="absolute start-1.5 end-2 top-12 h-0.5 bg-ink-200" />
    </span>
  );
}
