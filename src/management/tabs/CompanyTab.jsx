import { useEffect, useRef, useState } from 'react';
import { Building2, Check, ImagePlus, Palette, Sparkles, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { COMPANY } from '../../lib/config';
import { BRAND_PRESETS, applyBrand, isHexColor, readableBrand } from '../../lib/brand';
import { LOGO_TYPES, MAX_LOGO_MB, colourFromLogo, logoProblem, uploadLogo as sendLogo } from '../../lib/logo';
import { SLUG_PATTERN, slugify } from '../../auth/companyLink';
import { paperSettings } from '../../lib/paper';
import { COUNTRIES, CURRENCIES, currencyFor } from '../../lib/countries';
import CompanyLinkCard from './CompanyLinkCard';
import PapersCard from './PapersCard';
import { useToast } from '../../components/toastContext';
import { Card, Field, inputClass } from '../../components/ui';
import { buttonClass } from '../../components/styles';
import { t } from '../../i18n';

const FIELDS = [
  ['name', 'Company name', 120],
  ['address', 'Address', 200],
  ['license', 'Trade licence number', 40],
  ['trn', 'Tax number (TRN / VAT)', 40],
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
    country: COMPANY.country || COUNTRIES[0][0],
    currency: COMPANY.currency || 'AED',
    ref_prefix: COMPANY.refPrefix,
    logo_url: COMPANY.logo_url || '',
    brand_color: COMPANY.brand_color || BRAND_PRESETS[0]
  });
  const [logoColour, setLogoColour] = useState(null);
  const [slug, setSlug] = useState(() => COMPANY.slug || slugify(COMPANY.name));
  const [papers, setPapers] = useState(() => paperSettings(COMPANY.documents));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  // A country or currency typed in before these lists existed is kept as a choice.
  const countryOptions = COUNTRIES.map(([name]) => name).concat(COUNTRIES.some(([name]) => name === form.country) ? [] : [form.country]);
  const currencyOptions = CURRENCIES.includes(form.currency) ? CURRENCIES : [...CURRENCIES, form.currency];

  // Leaving the page without saving puts the saved colour back.
  useEffect(() => () => applyBrand(COMPANY.brand_color), []);

  // Preview the colour straight away.
  useEffect(() => {
    if (isHexColor(form.brand_color)) applyBrand(form.brand_color);
  }, [form.brand_color]);

  const pickColor = (color) => set('brand_color', color);

  // A new logo also suggests the colour, taken from the logo itself.
  const uploadLogo = async (e) => {
    const file = e.target.files?.[0];
    if (fileRef.current) fileRef.current.value = '';
    if (!file) return;
    const problem = logoProblem(file);
    if (problem) return showToast(problem, 'error');
    setUploading(true);
    const [result, colour] = await Promise.all([sendLogo(file), colourFromLogo(file)]);
    setUploading(false);
    if (result.error) return showToast(result.error, 'error');
    set('logo_url', result.url);
    setLogoColour(colour);
    if (colour) {
      pickColor(colour);
      showToast(t("Colour taken from your logo. Pick another if you prefer, then save."));
    }
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return showToast(t("Enter the company name."), 'error');
    if (!isHexColor(form.brand_color)) return showToast(t("Pick a colour."), 'error');
    setBusy(true);
    const values = Object.fromEntries(FIELDS.map(([key]) => [key, form[key].trim() || null]));
    values.ref_prefix = (values.ref_prefix || '').toUpperCase() || null;
    values.country = form.country;
    values.currency = form.currency;
    values.logo_url = form.logo_url || null;
    values.brand_color = readableBrand(form.brand_color);
    if (slug && !SLUG_PATTERN.test(slug)) {
      setBusy(false);
      return showToast(t("Fix the sign-in link first."), 'error');
    }
    values.slug = slug || null;
    values.documents = {
      ...papers,
      signer_name: papers.signer_name.trim(),
      signer_title: papers.signer_title.trim(),
      footer: papers.footer.trim()
    };
    const { error } = await supabase.from('companies').update(values).eq('id', COMPANY.id);
    if (error) {
      setBusy(false);
      if (error.code === '23505') return showToast(t("Another company already uses this sign-in link. Pick a different one."), 'error');
      return showToast(error.message, 'error');
    }
    COMPANY.brand_color = values.brand_color;
    showToast(t("Company details saved"));
    window.location.reload(); // every screen picks up the new name, logo and colour
  };

  return (
    <form onSubmit={save} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] items-start text-xs">
      <div className="space-y-6">
        <Card title={t("Company details")} icon={<Building2 className="w-4 h-4" />}>
          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map(([key, label, max]) => (
              <div key={key} className={key === 'address' || key === 'name' ? 'sm:col-span-2' : ''}>
                <Field label={t(label)} hint={key === 'ref_prefix' ? t("Starts the reference number on official letters, e.g. WS-EMP-001-…") : null}>
                  <input className={inputClass} value={form[key] || ''} maxLength={max} onChange={(e) => set(key, e.target.value)} />
                </Field>
              </div>
            ))}
            <Field label={t("Country")} hint={t("The WPS salary file, Emirates ID and UAE holidays show only for companies in the UAE.")}>
              <select className={inputClass} value={form.country} onChange={(e) => setForm((f) => ({ ...f, country: e.target.value, currency: currencyFor(e.target.value) }))}>
                {countryOptions.map((name) => <option key={name} value={name}>{t(name)}</option>)}
              </select>
            </Field>
            <Field label={t("Currency")} hint={t("Used for salaries, payslips and receipts.")}>
              <select className={inputClass} value={form.currency} onChange={(e) => set('currency', e.target.value)}>
                {currencyOptions.map((code) => <option key={code} value={code}>{code}</option>)}
              </select>
            </Field>
            <p className="sm:col-span-2 text-[11px] text-ink-500">{t("These appear on official letters and payslips.")}</p>
          </div>
        </Card>

        <PapersCard papers={papers} onChange={setPapers} />
      </div>

      <div className="space-y-6 lg:sticky lg:top-4">
        <Card title={t("Logo and colour")} icon={<Palette className="w-4 h-4" />}>
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-xl border border-cream-300 bg-cream-50 flex items-center justify-center overflow-hidden">
                {form.logo_url ? (
                  <img src={form.logo_url} alt={t("Logo")} className="max-h-full max-w-full object-contain" />
                ) : (
                  <Building2 className="w-6 h-6 text-ink-300" />
                )}
              </div>
              <div className="space-y-1.5">
                <input type="file" accept={LOGO_TYPES} ref={fileRef} onChange={uploadLogo} className="hidden" />
                <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className={`${buttonClass.secondary} text-xs`}>
                  <ImagePlus className="w-4 h-4" /> {uploading ? t("Uploading...") : form.logo_url ? t("Change logo") : t("Upload logo")}
                </button>
                {form.logo_url && (
                  <button
                    type="button"
                    onClick={() => set('logo_url', '')}
                    className="flex items-center gap-1 text-[11px] text-ink-500 hover:text-brand-700 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> {t("Remove logo")}
                  </button>
                )}
                <p className="text-[10px] text-ink-400">{t("PNG, JPG or WebP, up to {v0} MB. A square logo looks best.", { v0: MAX_LOGO_MB })}</p>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-ink-600 font-semibold block">{t("Main colour")}</span>
              <div className="flex flex-wrap gap-2">
                {[...new Set([...(logoColour ? [logoColour] : []), ...BRAND_PRESETS])].map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={color}
                    onClick={() => pickColor(color)}
                    style={{ background: color }}
                    className="h-8 w-8 rounded-full border-2 border-white shadow ring-1 ring-ink-200 flex items-center justify-center cursor-pointer"
                  >
                    {form.brand_color.toUpperCase() === color.toUpperCase() && <Check className="w-4 h-4 text-white" />}
                  </button>
                ))}
                <label className="h-8 w-8 rounded-full ring-1 ring-ink-200 overflow-hidden cursor-pointer relative" title={t("Any colour")}>
                  <input
                    type="color"
                    value={form.brand_color}
                    onChange={(e) => pickColor(e.target.value)}
                    className="absolute inset-0 w-[150%] h-[150%] -translate-x-1/4 -translate-y-1/4 cursor-pointer"
                  />
                </label>
              </div>
              {logoColour && (
                <p className="text-[10px] text-ink-500 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-brand-600" /> {t("The first colour is taken from your logo.")}
                </p>
              )}
              <p className="text-[10px] text-ink-400">{t("The whole app changes colour as you pick, so you can try them out. Very light colours are darkened a little so text stays readable. Save to keep it.")}</p>
            </div>
          </div>
        </Card>

        <CompanyLinkCard slug={slug} onChange={setSlug} saved={Boolean(COMPANY.slug) && slug === COMPANY.slug} />

        <button type="submit" disabled={busy || uploading} className={`${buttonClass.primary} w-full justify-center`}>
          {busy ? t("Saving...") : t("Save company details")}
        </button>
      </div>
    </form>
  );
}

