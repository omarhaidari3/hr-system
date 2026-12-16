import { Copy, ExternalLink, Link2 } from 'lucide-react';
import { useToast } from '../../components/toastContext';
import { Card, inputClass } from '../../components/ui';
import { buttonClass } from '../../components/styles';
import { SLUG_PATTERN, companyLinkUrl } from '../../auth/companyLink';
import { t } from '../../i18n';

// The company's own sign-in link, and a ready "Staff login" button for its website.
export default function CompanyLinkCard({ slug, onChange, saved }) {
  const showToast = useToast();
  const valid = SLUG_PATTERN.test(slug);
  const url = valid ? companyLinkUrl(slug) : '';
  const buttonCode = `<a href="${url}" style="display:inline-block;padding:10px 18px;border-radius:6px;background:#333;color:#fff;font-family:sans-serif;text-decoration:none">Staff login</a>`;

  const copy = async (text, done) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(done);
    } catch {
      showToast(t("Could not copy. Select the text and copy it yourself."), 'error');
    }
  };

  return (
    <Card title={t("Sign-in link")} icon={<Link2 className="w-4 h-4" />}>
      <div className="space-y-3">
        <p className="text-[11px] text-ink-500">{t("Your staff open this link to sign in. It shows your logo, name and colours.")}</p>
        <label className="block">
          <span className="flex items-stretch">
            <span className="px-2.5 flex items-center bg-cream-200 border border-e-0 border-ink-300 rounded-s-md text-[11px] text-ink-500 font-mono" dir="ltr">
              /c/
            </span>
            <input
              className={`${inputClass} !rounded-s-none font-mono`}
              dir="ltr"
              value={slug}
              maxLength={40}
              placeholder="your-company"
              onChange={(e) => onChange(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
            />
          </span>
        </label>
        {slug && !valid && <p className="text-[11px] text-brand-700">{t("Use 3 to 40 letters, numbers or dashes, not starting or ending with a dash.")}</p>}
        {valid && (
          <div className="space-y-2">
            <p className="font-mono text-[11px] text-ink-700 break-all bg-cream-100 border border-ink-200 rounded-md px-2.5 py-2" dir="ltr">
              {url}
            </p>
            {!saved && <p className="text-[11px] text-sand-700">{t("Save to start using this link.")}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => copy(url, t("Link copied"))} className={`${buttonClass.secondary} text-xs`}>
                <Copy className="w-3.5 h-3.5" /> {t("Copy link")}
              </button>
              <button type="button" onClick={() => copy(buttonCode, t("Button code copied"))} className={`${buttonClass.secondary} text-xs`}>
                <Copy className="w-3.5 h-3.5" /> {t("Copy button for your website")}
              </button>
              {saved && (
                <a href={url} target="_blank" rel="noreferrer" className={`${buttonClass.secondary} text-xs`}>
                  <ExternalLink className="w-3.5 h-3.5" /> {t("Open")}
                </a>
              )}
            </div>
            <p className="text-[10px] text-ink-400">{t("Paste the button code into your website builder (an HTML or embed block) to add a \"Staff login\" button.")}</p>
          </div>
        )}
      </div>
    </Card>
  );
}
