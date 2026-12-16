import { useEffect, useRef, useState } from 'react';
import { Building2, Check, ImagePlus, Paintbrush, Palette, RotateCcw, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { COMPANY } from '../../lib/config';
import {
  BRAND_PRESETS,
  CLASSIC_THEME,
  DEFAULT_THEME,
  THEME_BACKGROUNDS,
  THEME_CORNERS,
  THEME_FONTS,
  THEME_PANELS,
  THEME_TEXT,
  applyBrand,
  applyTheme,
  isHexColor,
  normalizeTheme
} from '../../lib/brand';
import { SLUG_PATTERN, slugify } from '../../auth/companyLink';
import { paperSettings } from '../../lib/paper';
import CompanyLinkCard from './CompanyLinkCard';
import PapersCard from './PapersCard';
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
  const [theme, setTheme] = useState(() => normalizeTheme(COMPANY.theme));
  const [slug, setSlug] = useState(() => COMPANY.slug || slugify(COMPANY.name));
  const [papers, setPapers] = useState(() => paperSettings(COMPANY.documents));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  // Leaving the page without saving puts the saved look back.
  useEffect(
    () => () => {
      applyBrand(COMPANY.brand_color);
      applyTheme(COMPANY.theme, COMPANY.brand_color);
    },
    []
  );

  // Preview every change straight away.
  useEffect(() => {
    if (!isHexColor(form.brand_color)) return;
    applyBrand(form.brand_color);
    applyTheme(theme, form.brand_color);
  }, [theme, form.brand_color]);

  const pickColor = (color) => set('brand_color', color);
  const changeTheme = (key, value) => setTheme((current) => ({ ...current, [key]: value }));
  const resetTheme = () => setTheme(DEFAULT_THEME);
  const classicTheme = () => setTheme(CLASSIC_THEME);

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
    values.theme = theme;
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
    COMPANY.theme = theme; // so leaving the page keeps the new look until the reload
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
                <Field label={t(label)} hint={key === 'ref_prefix' ? t("Starts the reference number on official letters, e.g. EE-EMP-001-…") : null}>
                  <input className={inputClass} value={form[key] || ''} maxLength={max} onChange={(e) => set(key, e.target.value)} />
                </Field>
              </div>
            ))}
            <p className="sm:col-span-2 text-[11px] text-ink-500">{t("These appear on official letters and payslips.")}</p>
          </div>
        </Card>

        <Card
          title={t("Design")}
          icon={<Paintbrush className="w-4 h-4" />}
          right={
            <span className="flex items-center gap-3">
              <button type="button" onClick={classicTheme} className="text-[11px] text-ink-500 hover:text-brand-700 cursor-pointer">
                {t("Classic paper style")}
              </button>
              <button type="button" onClick={resetTheme} className="flex items-center gap-1 text-[11px] text-ink-500 hover:text-brand-700 cursor-pointer">
                <RotateCcw className="w-3 h-3" /> {t("Default look")}
              </button>
            </span>
          }
        >
          <div className="space-y-6">
            <Choice label={t("Font")}>
              {THEME_FONTS.map((o) => (
                <Option key={o.id} selected={theme.font === o.id} onClick={() => changeTheme('font', o.id)} label={t(o.label)}>
                  <span className="text-xl leading-none text-ink-800" style={{ fontFamily: o.sample }}>
                    Aa
                  </span>
                </Option>
              ))}
            </Choice>

            <Choice label={t("Text colour")}>
              {THEME_TEXT.map((o) => (
                <Option key={o.id} selected={theme.text === o.id} onClick={() => changeTheme('text', o.id)} label={t(o.label)}>
                  <span
                    className="h-6 w-6 rounded-full ring-1 ring-black/10"
                    style={{
                      background: o.swatch || `color-mix(in oklab, ${form.brand_color} 30%, #262626)`
                    }}
                  />
                </Option>
              ))}
            </Choice>

            <Choice label={t("Background")}>
              {THEME_BACKGROUNDS.map((o) => (
                <Option key={o.id} selected={theme.background === o.id} onClick={() => changeTheme('background', o.id)} label={t(o.label)}>
                  <span className="h-6 w-9 rounded-sm ring-1 ring-black/15" style={{ background: o.swatch }} />
                </Option>
              ))}
            </Choice>

            <Choice label={t("Corners")}>
              {THEME_CORNERS.map((o) => (
                <Option key={o.id} selected={theme.corners === o.id} onClick={() => changeTheme('corners', o.id)} label={t(o.label)}>
                  <span className="h-6 w-9 border-2 border-ink-500 bg-white" style={{ borderRadius: o.preview }} />
                </Option>
              ))}
            </Choice>

            <Choice label={t("Side menu and header")}>
              {THEME_PANELS.map((o) => (
                <Option key={o.id} selected={theme.panel === o.id} onClick={() => changeTheme('panel', o.id)} label={t(o.label)}>
                  <span
                    className="h-6 w-9 rounded-sm ring-1 ring-black/10"
                    style={{
                      background: o.id === 'dark' ? 'var(--color-ink-900)' : o.id === 'bright' ? 'var(--color-brand-600)' : 'var(--color-brand-800)'
                    }}
                  />
                </Option>
              ))}
            </Choice>

            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <Toggle checked={theme.texture} onChange={(v) => changeTheme('texture', v)} label={t("Paper and linen texture")} />
              <Toggle checked={theme.underline} onChange={(v) => changeTheme('underline', v)} label={t("Hand-drawn line under page titles")} />
            <Toggle checked={theme.statusColours} onChange={(v) => changeTheme('statusColours', v)} label={t("Green and beige for statuses (off: main colour and greys only)")} />
            </div>
            <p className="text-[10px] text-ink-400">{t("Everyone in your company sees this design. Changes show straight away; save to keep them.")}</p>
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
                <input type="file" accept="image/png,image/jpeg,image/webp" ref={fileRef} onChange={uploadLogo} className="hidden" />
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
                  <input
                    type="color"
                    value={form.brand_color}
                    onChange={(e) => pickColor(e.target.value)}
                    className="absolute inset-0 w-[150%] h-[150%] -translate-x-1/4 -translate-y-1/4 cursor-pointer"
                  />
                </label>
              </div>
              <p className="text-[10px] text-ink-400">{t("The whole app changes colour as you pick, so you can try them out. Save to keep it.")}</p>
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

function Choice({ label, children }) {
  return (
    <div className="space-y-2">
      <span className="text-ink-600 font-semibold block">{label}</span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Option({ selected, onClick, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`relative min-w-[76px] flex flex-col items-center gap-1.5 px-3 py-2.5 rounded-lg border bg-cream-50 cursor-pointer transition-colors ${
        selected ? 'border-brand-600 ring-1 ring-brand-600' : 'border-ink-200 hover:border-ink-400'
      }`}
    >
      {children}
      <span className={`text-[10px] ${selected ? 'text-brand-700 font-semibold' : 'text-ink-600'}`}>{label}</span>
      {selected && (
        <span className="absolute -top-1.5 -end-1.5 h-4 w-4 rounded-full bg-brand-600 text-white flex items-center justify-center">
          <Check className="w-2.5 h-2.5" />
        </span>
      )}
    </button>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer text-ink-700">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-brand-600 cursor-pointer" />
      {label}
    </label>
  );
}
