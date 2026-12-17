import { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { COMPANY } from '../lib/config';
import { BRAND_PRESETS, applyBrand, readableBrand } from '../lib/brand';
import { LOGO_TYPES, brandSetupKey, colourFromLogo, logoProblem, uploadLogo } from '../lib/logo';
import { useToast } from '../components/toastContext';
import { buttonClass } from '../components/styles';
import { t } from '../i18n';

// Shown once to a new company's owner or HR admin: upload the logo, the app
// takes the colour from it, they see the result and keep it or pick another.

export default function BrandSetup({ onClose }) {
  const showToast = useToast();
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [fromLogo, setFromLogo] = useState(null);
  const [colour, setColour] = useState(COMPANY.brand_color || BRAND_PRESETS[0]);
  const [busy, setBusy] = useState(false);

  // The whole app behind the window changes as they choose.
  useEffect(() => {
    applyBrand(colour);
  }, [colour]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const choose = async (e) => {
    const picked = e.target.files?.[0];
    if (fileRef.current) fileRef.current.value = '';
    if (!picked) return;
    const problem = logoProblem(picked);
    if (problem) return showToast(problem, 'error');
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
    const found = await colourFromLogo(picked);
    setFromLogo(found);
    if (found) setColour(found);
  };

  const later = () => {
    localStorage.setItem(brandSetupKey(), 'skipped');
    applyBrand(COMPANY.brand_color);
    onClose();
  };

  const save = async () => {
    setBusy(true);
    const values = { brand_color: readableBrand(colour) };
    if (file) {
      const result = await uploadLogo(file);
      if (result.error) {
        setBusy(false);
        return showToast(result.error, 'error');
      }
      values.logo_url = result.url;
    }
    const { error } = await supabase.from('companies').update(values).eq('id', COMPANY.id);
    if (error) {
      setBusy(false);
      return showToast(error.message, 'error');
    }
    localStorage.setItem(brandSetupKey(), 'done');
    window.location.reload(); // every screen picks up the logo and colour
  };

  const swatches = [...new Set([...(fromLogo ? [fromLogo] : []), ...BRAND_PRESETS])];
  const initials = COMPANY.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  return (
    <div className="shade-in fixed inset-0 z-50 flex items-center justify-center bg-ink-950/45 backdrop-blur-[2px] p-4 overflow-y-auto">
      <div role="dialog" aria-modal="true" aria-label={t("Make it look like your company")} className="window-in w-full max-w-3xl bg-cream-50 rounded-2xl shadow-xl overflow-hidden grid md:grid-cols-2 text-sm">
        <div className="p-7 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">{t("Welcome to Wasl")}</p>
            <h2 className="heading-display text-3xl leading-tight text-ink-900">{t("Make it look like your company")}</h2>
            <p className="text-ink-600 leading-relaxed">{t("Upload your logo. We take your colour from it and set up the whole app for your team.")}</p>
          </div>

          <input type="file" accept={LOGO_TYPES} ref={fileRef} onChange={choose} className="hidden" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full rounded-xl border-2 border-dashed border-ink-300 bg-white hover:border-brand-500 transition-colors p-5 flex items-center gap-4 cursor-pointer text-start"
          >
            <span className="h-14 w-14 rounded-lg bg-cream-100 border border-ink-200 flex items-center justify-center overflow-hidden shrink-0">
              {preview ? <img src={preview} alt="" className="max-h-full max-w-full object-contain" /> : <ImagePlus className="w-6 h-6 text-ink-400" />}
            </span>
            <span>
              <span className="block font-semibold text-ink-900">{file ? t("Change logo") : t("Upload your logo")}</span>
              <span className="block text-xs text-ink-500">{t("PNG, JPG or WebP, up to 2 MB")}</span>
            </span>
          </button>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-700">{t("Main colour")}</p>
            <div className="flex flex-wrap gap-2">
              {swatches.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={c}
                  onClick={() => setColour(c)}
                  style={{ background: c }}
                  className="h-8 w-8 rounded-full border-2 border-white shadow ring-1 ring-ink-200 flex items-center justify-center cursor-pointer"
                >
                  {colour.toUpperCase() === c.toUpperCase() && <Check className="w-4 h-4 text-white" />}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-ink-500 min-h-4 flex items-center gap-1">
              {fromLogo ? (
                <>
                  <Sparkles className="w-3 h-3 text-brand-600" /> {t("The first colour is taken from your logo.")}
                </>
              ) : file ? (
                t("Your logo has no strong colour, so pick one you like.")
              ) : null}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button type="button" onClick={save} disabled={busy} className={buttonClass.primary}>
              {busy ? t("Saving...") : t("Looks good")}
            </button>
            <button type="button" onClick={later} disabled={busy} className={buttonClass.ghost}>
              {t("Skip for now")}
            </button>
          </div>
          <p className="text-[11px] text-ink-400">{t("You can change this any time under Company & branding.")}</p>
        </div>

        {/* What the team will see */}
        <div className="bg-cream-200 p-7 sm:p-8 flex items-center justify-center" aria-hidden="true">
          <div className="w-full max-w-[300px] rounded-xl overflow-hidden border border-ink-200 bg-cream-50 shadow-lg text-[11px]">
            <div className="bg-brand-800 text-white p-4 flex items-center gap-3">
              <span className="h-10 w-10 rounded-lg bg-white flex items-center justify-center overflow-hidden shrink-0">
                {preview ? <img src={preview} alt="" className="max-h-full max-w-full object-contain p-1" /> : <span className="font-semibold text-brand-800">{initials || 'HR'}</span>}
              </span>
              <div className="min-w-0">
                <p className="font-semibold truncate">{COMPANY.name}</p>
                <p className="text-white/60">{t("Staff office")}</p>
              </div>
            </div>
            <div className="p-4 space-y-3">
              <p className="heading-display text-lg text-ink-900">{t("Good morning")}</p>
              <div className="rounded-lg border border-ink-200 bg-white p-3 flex items-center justify-between">
                <div>
                  <p className="text-ink-500">{t("Leave requests")}</p>
                  <p className="text-xl font-semibold text-ink-900">3</p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-sage-50 text-sage-700 font-semibold">{t("Approved")}</span>
              </div>
              <div className="flex gap-2">
                <span className="flex-1 text-center px-3 py-2 rounded-lg bg-brand-600 text-white font-semibold">{t("Approve")}</span>
                <span className="flex-1 text-center px-3 py-2 rounded-lg border border-ink-300 bg-white text-ink-700 font-semibold">{t("Decline")}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
