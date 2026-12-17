// The bar along the bottom on phones: the main pages, one tap away.
// items: [{ id, label, icon, badge }]
export default function PhoneTabBar({ items, active, onSelect }) {
  return (
    <nav className="md:hidden shrink-0 border-t border-ink-200 bg-cream-50 pb-[env(safe-area-inset-bottom)]">
      <div className="flex">
        {items.map(({ id, label, icon: Icon, badge }) => {
          const on = id === active;
          return (
            <button
              key={id}
              onClick={() => onSelect(id)}
              aria-current={on ? 'page' : undefined}
              className={`relative flex-1 min-w-0 flex flex-col items-center gap-1 pt-2.5 pb-2 text-[10.5px] font-semibold cursor-pointer transition-colors active:scale-95 ${on ? 'text-brand-700' : 'text-ink-500'}`}
            >
              {/* A short line marks the open page; it grows in when you tap. */}
              <span className={`absolute top-0 h-0.5 rounded-full bg-brand-600 transition-all duration-300 ${on ? 'w-6 opacity-100' : 'w-0 opacity-0'}`} />
              <span className={`relative transition-transform duration-300 ${on ? '-translate-y-0.5' : ''}`}>
                <Icon className="w-5 h-5" strokeWidth={on ? 2.25 : 1.75} />
                {badge > 0 && (
                  <span className="absolute -top-1.5 -end-2.5 min-w-4 px-1 rounded-full bg-brand-600 text-white text-[9.5px] leading-4 text-center">{badge}</span>
                )}
              </span>
              <span className="max-w-full truncate px-0.5">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
