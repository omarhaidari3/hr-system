import { useEffect } from 'react';
import { ChevronRight } from 'lucide-react';
import { COMPANY } from '../lib/config';
import { WaslMark } from '../components/WaslLogo';
import { Avatar } from '../components/ui';
import { t } from '../i18n';

// The phone layout (under 768px wide), in the style people know from social apps:
// a plain top bar, a row of round team photos, a feed, a bar of icons at the bottom
// and panels that slide up. Computers keep the side menu.

// Top bar: the company's logo (or the Wasl mark) and a title; icons on the right.
export function TopBar({ title, children }) {
  return (
    <header className="md:hidden shrink-0 h-14 px-4 flex items-center justify-between gap-3 bg-cream-50/95 backdrop-blur border-b border-ink-100">
      <div className="flex items-center gap-2.5 min-w-0">
        {COMPANY.logo_url ? (
          <img src={COMPANY.logo_url} alt="" className="h-7 w-7 rounded-lg object-contain bg-white" />
        ) : (
          <WaslMark className="h-7 w-7 shrink-0" interactive />
        )}
        <span className="font-semibold text-[17px] tracking-tight text-ink-900 truncate">{title}</span>
      </div>
      <div className="flex items-center -me-1.5">{children}</div>
    </header>
  );
}

export function TopIcon({ icon: Icon, label, badge, onClick }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className="relative p-2 rounded-full text-ink-800 active:scale-90 transition-transform cursor-pointer">
      <Icon className="w-[22px] h-[22px]" strokeWidth={1.8} />
      {badge > 0 && <span className="absolute top-1 end-1 min-w-4 px-1 rounded-full bg-brand-600 text-white text-[9.5px] leading-4 text-center ring-2 ring-cream-50">{badge}</span>}
    </button>
  );
}

// Round photos across the top. A ring in the company colour means "on shift" (or
// "online"); a grey ring means not right now. Lit people come first.
export function TeamRow({ people, onPick, litLabel }) {
  if (!people.length) return null;
  const sorted = [...people].sort((a, b) => Number(b.lit) - Number(a.lit));
  return (
    <div className="border-b border-ink-100 bg-cream-50">
      <div className="flex gap-3.5 overflow-x-auto px-4 scroll-px-4 pt-3 pb-3 snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {sorted.map((p) => (
          <button key={p.id} onClick={() => onPick?.(p)} className="snap-start shrink-0 w-16 flex flex-col items-center gap-1.5 cursor-pointer active:scale-95 transition-transform">
            <span className={`team-ring rounded-full p-[2.5px] ${p.lit ? 'is-lit' : ''}`}>
              <span className="block rounded-full p-[2px] bg-cream-50">
                <Avatar url={p.avatar} name={p.name} className="h-14 w-14 rounded-full text-base" />
              </span>
            </span>
            <span className={`w-full truncate text-center text-[11px] ${p.lit ? 'text-ink-800 font-medium' : 'text-ink-500'}`}>{p.name.split(' ')[0]}</span>
          </button>
        ))}
      </div>
      {litLabel && (
        <p className="px-4 pb-2.5 -mt-1 text-[11px] text-ink-500 flex items-center gap-1.5">
          <span className="team-ring is-lit h-2 w-2 rounded-full" /> {litLabel}
        </p>
      )}
    </div>
  );
}

// A panel that slides up from the bottom. Tap outside or press Escape to close.
export function Sheet({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="shade-in fixed inset-0 z-50 flex items-end bg-ink-950/45 backdrop-blur-[2px]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="sheet-in w-full max-h-[88dvh] overflow-y-auto rounded-t-3xl bg-cream-50 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="sticky top-0 bg-cream-50 pt-2.5 pb-3 z-10">
          <span className="block mx-auto h-1 w-10 rounded-full bg-ink-200" aria-hidden="true" />
          {title && <p className="mt-3 text-center font-semibold text-sm text-ink-900">{title}</p>}
        </div>
        <div className="px-3">{children}</div>
      </div>
    </div>
  );
}

export function SheetItem({ icon: Icon, label, hint, badge, onClick, danger }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-3.5 px-3 py-3 rounded-xl text-start active:bg-cream-200 transition-colors cursor-pointer ${danger ? 'text-danger-700' : 'text-ink-900'}`}>
      <span className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center ${danger ? 'bg-danger-50' : 'bg-cream-200 text-brand-700'}`}>
        <Icon className="w-5 h-5" strokeWidth={1.8} />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-ink-500 truncate">{hint}</span>}
      </span>
      {badge > 0 && <span className="min-w-5 px-1.5 rounded-full bg-brand-600 text-white text-[11px] leading-5 text-center">{badge}</span>}
      {!danger && <ChevronRight className="w-4 h-4 text-ink-300 rtl:rotate-180" />}
    </button>
  );
}

// The person at the top of the "Me" panel.
export function MeHeader({ profile, role }) {
  return (
    <div className="flex items-center gap-3.5 px-3 pb-4 mb-1 border-b border-ink-100">
      <Avatar url={profile.avatar} name={profile.name} className="h-14 w-14 rounded-full text-lg" />
      <div className="min-w-0">
        <p className="font-semibold text-base text-ink-900 truncate">{profile.name}</p>
        <p className="text-xs text-ink-500 truncate">{[role || profile.role, COMPANY.name].filter(Boolean).join(' · ')}</p>
      </div>
    </div>
  );
}

// The end of a feed.
export function AllCaughtUp() {
  return (
    <div className="py-10 flex flex-col items-center gap-2 text-center">
      <span className="team-ring is-lit rounded-full p-[2px]">
        <span className="h-12 w-12 rounded-full bg-cream-50 flex items-center justify-center text-brand-700">
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </span>
      </span>
      <p className="font-semibold text-sm text-ink-900">{t("You're all caught up")}</p>
      <p className="text-xs text-ink-500">{t("New requests will show up here.")}</p>
    </div>
  );
}
