import { useEffect } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { leaveDemo } from './demoMode';
import { t } from '../i18n';

// The strip across the top of the demo: says it's a sample company and offers the way out.
export default function DemoBar() {
  useEffect(() => {
    document.body.classList.add('wasl-demo');
    return () => document.body.classList.remove('wasl-demo');
  }, []);

  return (
    <div className="demo-bar fixed top-0 inset-x-0 z-40 flex items-center justify-between gap-3 px-3 sm:px-5 bg-ink-900 text-cream-50 text-xs sm:text-sm">
      <p className="truncate">
        <span className="font-semibold">{t("You're trying a demo.")}</span>{' '}
        <span className="text-cream-200/80 hidden sm:inline">{t("This is a sample company. Nothing you change is saved.")}</span>
      </p>
      <div className="flex items-center gap-1.5 shrink-0">
        <button onClick={() => leaveDemo('/signup')} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-brand-600 hover:bg-brand-700 font-semibold cursor-pointer">
          {t("Create your company")} <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
        </button>
        <button onClick={() => leaveDemo('/')} aria-label={t("Leave the demo")} title={t("Leave the demo")} className="p-1.5 rounded-md hover:bg-white/10 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
