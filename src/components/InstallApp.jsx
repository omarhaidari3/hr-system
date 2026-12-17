import { useEffect, useState } from 'react';
import { Share, SquarePlus, Smartphone } from 'lucide-react';
import { Modal } from './ui';
import { WaslMark } from './WaslLogo';
import { installMode, onInstallChange, promptInstall } from '../lib/install';
import { t } from '../i18n';

// "Install the app" for phones (free, no app store). Shows only when the
// device can install it and it isn't installed yet.
// variant "card": a small panel (sign-in page) · "link": a footer link (homepage)
export default function InstallApp({ variant = 'card' }) {
  const [mode, setMode] = useState(() => installMode());
  const [steps, setSteps] = useState(false);

  useEffect(() => onInstallChange(() => setMode(installMode())), []);

  if (!mode) return null;

  const install = () => (mode === 'ios' ? setSteps(true) : promptInstall());

  return (
    <>
      {variant === 'link' ? (
        <button type="button" onClick={install} className="hover:text-ink-800 inline-flex items-center gap-1.5">
          <Smartphone className="w-3.5 h-3.5" /> {t("Install the app")}
        </button>
      ) : (
        <button
          type="button"
          onClick={install}
          className="w-full flex items-center gap-3 rounded-lg border border-ink-200 bg-white px-3.5 py-3 text-start hover:border-brand-300 transition-colors"
        >
          <WaslMark className="h-9 w-9 shrink-0" />
          <span className="flex-1 leading-snug">
            <span className="block text-sm font-semibold text-ink-900">{t("Install Wasl on your phone")}</span>
            <span className="block text-xs text-ink-500">{t("Opens like an app, from your home screen. Free.")}</span>
          </span>
          <span className="text-xs font-semibold text-brand-700">{t("Install")}</span>
        </button>
      )}

      {steps && (
        <Modal title={t("Add Wasl to your home screen")} subtitle={t("Two taps in Safari:")} onClose={() => setSteps(false)} size="sm">
          <ol className="space-y-4 text-sm text-ink-700">
            <li className="flex items-center gap-3">
              <span className="h-9 w-9 shrink-0 rounded-lg bg-cream-200 text-ink-800 flex items-center justify-center"><Share className="w-4 h-4" /></span>
              <span>{t("Tap the Share button at the bottom of Safari.")}</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="h-9 w-9 shrink-0 rounded-lg bg-cream-200 text-ink-800 flex items-center justify-center"><SquarePlus className="w-4 h-4" /></span>
              <span>{t("Choose \"Add to Home Screen\", then tap Add.")}</span>
            </li>
            <li className="flex items-center gap-3">
              <WaslMark className="h-9 w-9 shrink-0" />
              <span>{t("Wasl is now on your home screen. Open it from there.")}</span>
            </li>
          </ol>
          <p className="mt-5 text-xs text-ink-500">{t("Using Chrome on iPhone? Open this page in Safari first.")}</p>
        </Modal>
      )}
    </>
  );
}
