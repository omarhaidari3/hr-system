// Tabs inside a page, e.g. Requests → Waiting / Leave / Advances & loans / Letters.
// items: [{ id, label, badge }]
export default function SubTabs({ items, value, onChange }) {
  return (
    <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div role="tablist" className="inline-flex items-center gap-1 rounded-xl bg-cream-200/70 p-1 ring-1 ring-inset ring-cream-300 text-[13px]">
        {items.map(({ id, label, badge }) => {
          const on = id === value;
          return (
            <button
              key={id}
              role="tab"
              aria-selected={on}
              onClick={() => onChange(id)}
              className={`relative whitespace-nowrap px-3.5 py-2 rounded-lg font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                on ? 'bg-white text-ink-900 shadow-sm ring-1 ring-cream-300' : 'text-ink-500 hover:text-ink-800'
              }`}
            >
              {label}
              {badge > 0 && <span className="min-w-[18px] px-1 rounded-full bg-brand-600 text-white text-[10px] leading-[18px] text-center tabular-nums">{badge}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
