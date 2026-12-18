import { Plus } from 'lucide-react';
import { Avatar } from './ui';

// The bar along the bottom on phones: icons only, like social apps.
// items: [{ id, label, icon, badge, kind: 'plus' | 'me', profile }]
// The label is read out by screen readers and shown as a tooltip.
export default function PhoneTabBar({ items, active, onSelect }) {
  return (
    <nav className="md:hidden shrink-0 border-t border-ink-100 bg-cream-50/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center h-14">
        {items.map(({ id, label, icon: Icon, badge, kind, profile }) => {
          const on = id === active;
          return (
            <button
              key={id}
              onClick={() => onSelect(id)}
              aria-label={label}
              title={label}
              aria-current={on ? 'page' : undefined}
              className="relative flex-1 h-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
            >
              {kind === 'plus' ? (
                <span className="h-8 w-8 rounded-[10px] border-[1.8px] border-ink-900 text-ink-900 flex items-center justify-center">
                  <Plus className="w-5 h-5" strokeWidth={2} />
                </span>
              ) : kind === 'me' ? (
                <span className={`rounded-full p-[1.5px] ${on ? 'ring-[1.8px] ring-ink-900' : ''}`}>
                  <Avatar url={profile?.avatar} name={profile?.name} className="h-7 w-7 rounded-full text-[11px]" />
                </span>
              ) : (
                <span className="relative">
                  <Icon className={`w-[25px] h-[25px] transition-colors ${on ? 'text-ink-900' : 'text-ink-500'}`} strokeWidth={on ? 2.3 : 1.7} />
                  {badge > 0 && (
                    <span className="absolute -top-1 -end-2 min-w-4 px-1 rounded-full bg-brand-600 text-white text-[9.5px] leading-4 text-center ring-2 ring-cream-50">{badge}</span>
                  )}
                </span>
              )}
              {/* A small dot under the open page. */}
              <span className={`absolute bottom-1.5 h-1 w-1 rounded-full bg-brand-600 transition-opacity duration-300 ${on && !kind ? 'opacity-100' : 'opacity-0'}`} />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
