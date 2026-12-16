import { useRef, useState } from 'react';
import { Building2, Check, ImagePlus, Palette, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { COMPANY } from '../../lib/config';
import { BRAND_PRESETS, applyBrand, isHexColor } from '../../lib/brand';
import { useToast } from '../../components/toastContext';
import { Card, Field, inputClass } from '../../components/ui';
import { buttonClass } from '../../components/styles';
import { t } from '../../i18n';

const MAX_LOGO_MB = 2;
const FIELDS = [
  ['name', 'Company name', 120],
  ['address', 'Address', 200],
  ['license', 'Trade licence number', 40],
  ['trn', 'Tax registration number (TRN)', 40],
  ['country', 'Country', 60],
  ['ref_prefix', 'Letter reference prefix', 6]
];

// The company's own details, logo and colour. They appear on every screen,
// letter and payslip of this company only.
export default function CompanyTab() {
  const showToast = useToast();
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    name: COMPANY.name,
    address: COMPANY.address,
    license: COMPANY.license,
    trn: COMPANY.trn,
    country: COMPANY.country,
    ref_prefix: COMPANY.refPrefix,
    logo_url: COMPANY.logo_url || '',
    brand_color: COMPANY.brand_color || BRAND_PRESETS[0]
  });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const pickColor = (color) => {
    set('brand_color', color);
    if (isHexColor(color)) applyBrand(color); // preview straight away
  };

  const uploadLogo = async (e) => {
    const file = e.target.files?.[0];
    if (fileRef.current) fileRef.current.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return showToast(t("Use a PNG, JPG or WebP image."), 'error');
    if (file.size > MAX_LOGO_MB * 1024 * 1024) return showToast(t("Files must be under {v0} MB.", { v0: MAX_LOGO_MB }), 'error');
    setUploading(true);
    const ext = file.type.split('/')[1].replace('jpeg', 'jpg');
    const path = `${COMPANY.id}/logo-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('company-logos').upload(path, file, { contentType: file.type });
    setUploading(false);
    if (error) return showToast(error.message, 'error');
    set('logo_url', supabase.storage.from('company-logos').getPublicUrl(path).data.publicUrl);
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return showToast(t("Enter the company name."), 'error');
    if (!isHexColor(form.brand_color)) return showToast(t("Pick a colour."), 'error');
    setBusy(true);
    const values = Object.fromEntries(FIELDS.map(([key]) => [key, form[key].trim() || null]));
    values.ref_prefix = (values.ref_prefix || '').toUpperCase() || null;
    values.logo_url = form.logo_url || null;
    values.brand_color = form.brand_color.toUpperCase();
    const { error } = await supabase.from('companies').update(values).eq('id', COMPANY.id);
    if (error) {
      setBusy(false);
      return showToast(error.message, 'error');
    }
    showToast(t("Company details saved"));
    window.location.reload(); // every screen picks up the new name, logo and colour
  };

  return (
    <form onSubmit={save} className="grid gap-6 lg:grid-cols-[1fr_340px] items-start text-xs">
      <Card title={t("Company details")} icon={<Building2 className="w-4 h-4" />}>
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map(([key, label, max]) => (
            <div key={key} className={key === 'address' || key === 'name' ? 'sm:col-span-2' : ''}>
              <Field label={t(label)} hint={key === 'ref_prefix' ? t("Starts the reference number on official letters, e.g. EE-EMP-001-…") : null}>
                <input className={inputClass} value={form[key] || ''} maxLength={max} onChange={(e) => set(key, e.target.value)} />
              </Field>
            </div>
          ))}
          <p className="sm:col-span-2 text-[11px] text-ink-500">{t("These appear on official letters and payslips.")}</p>
        </div>
      </Card>

      <div className="space-y-6">
        <Card title={t("Logo and colour")} icon={<Palette className="w-4 h-4" />}>
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-xl border border-cream-300 bg-cream-50 flex items-center justify-center overflow-hidden">
                {form.logo_url ? <img src={form.logo_url} alt={t("Logo")} className="max-h-full max-w-full object-contain" /> : <Building2 className="w-6 h-6 text-ink-300" />}
              </div>
              <div className="space-y-1.5">
                <input type="file" accept="image/png,image/jpeg,image/webp" ref={fileRef} onChange={uploadLogo} className="hidden" />
                <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className={`${buttonClass.secondary} text-xs`}>
                  <ImagePlus className="w-4 h-4" /> {uploading ? t("Uploading...") : form.logo_url ? t("Change logo") : t("Upload logo")}
                </button>
                {form.logo_url && (
                  <button type="button" onClick={() => set('logo_url', '')} className="flex items-center gap-1 text-[11px] text-ink-500 hover:text-brand-700 cursor-pointer">
                    <Trash2 className="w-3 h-3" /> {t("Remove logo")}
                  </button>
                )}
                <p className="text-[10px] text-ink-400">{t("PNG, JPG or WebP, up to {v0} MB. A square logo looks best.", { v0: MAX_LOGO_MB })}</p>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-ink-600 font-semibold block">{t("Main colour")}</span>
              <div className="flex flex-wrap gap-2">
                {BRAND_PRESETS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={color}
                    onClick={() => pickColor(color)}
                    style={{ background: color }}
                    className="h-8 w-8 rounded-full border-2 border-white shadow ring-1 ring-ink-200 flex items-center justify-center cursor-pointer"
                  >
                    {form.brand_color.toUpperCase() === color && <Check className="w-4 h-4 text-white" />}
                  </button>
                ))}
                <label className="h-8 w-8 rounded-full ring-1 ring-ink-200 overflow-hidden cursor-pointer relative" title={t("Any colour")}>
                  <input type="color" value={form.brand_color} onChange={(e) => pickColor(e.target.value)} className="absolute inset-0 w-[150%] h-[150%] -translate-x-1/4 -translate-y-1/4 cursor-pointer" />
                </label>
              </div>
              <p className="text-[10px] text-ink-400">{t("The whole app changes colour as you pick, so you can try them out. Save to keep it.")}</p>
            </div>
          </div>
        </Card>

        <button type="submit" disabled={busy || uploading} className={`${buttonClass.primary} w-full justify-center`}>
          {busy ? t("Saving...") : t("Save company details")}
        </button>
      </div>
    </form>
  );
}
