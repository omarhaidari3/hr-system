import { useState } from 'react';
import { CornerDownLeft, Search } from 'lucide-react';
import { Avatar } from '../components/ui';
import { t } from '../i18n';

// Ctrl+K search box: jump to any page or open anyone's profile.
export default function QuickSearch({ pages, employees, onPage, onPerson, onClose }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const q = query.trim().toLowerCase();
  const pageHits = pages.filter((p) => !q || p.label.toLowerCase().includes(q)).map((p) => ({ type: 'page', key: `p-${p.id}`, item: p }));
  const peopleHits = (q ? employees.filter((e) => `${e.name} ${e.emp_code} ${e.role} ${e.department} ${e.email}`.toLowerCase().includes(q)) : employees.slice(0, 5)).slice(0, 8).map((e) => ({ type: 'person', key: `e-${e.id}`, item: e }));
  const results = [...peopleHits, ...pageHits];
  const current = Math.min(active, Math.max(results.length - 1, 0));

  const choose = (r) => {
    if (!r) return;
    if (r.type === 'page') onPage(r.item.id);
    else onPerson(r.item);
    onClose();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((current + 1) % Math.max(results.length, 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((current - 1 + results.length) % Math.max(results.length, 1));
    } else if (e.key === 'Enter') choose(results[current]);
  };

  const renderGroup = (title, list) =>
    list.length > 0 && (
      <div>
        <p className="px-4 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">{title}</p>
        {list.map((r) => {
          const index = results.indexOf(r);
          const isActive = index === current;
          const Icon = r.type === 'page' ? r.item.icon : null;
          return (
            <button
              key={r.key}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(r)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-start cursor-pointer ${isActive ? 'bg-cream-200/80' : ''}`}
            >
              {r.type === 'person' ? (
                <Avatar url={r.item.avatar} name={r.item.name} className="h-8 w-8 rounded-lg text-xs" />
              ) : (
                <span className="h-8 w-8 rounded-lg bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink-900 truncate">{r.type === 'person' ? r.item.name : r.item.label}</span>
                <span className="block text-[10px] text-ink-400 truncate">
                  {r.type === 'person' ? `${r.item.emp_code} · ${r.item.role || ''} · ${r.item.department || ''}` : `Go to ${r.item.label}`}
                </span>
              </span>
              {isActive && <CornerDownLeft className="w-3.5 h-3.5 text-ink-400" />}
            </button>
          );
        })}
      </div>
    );

  return (
    <div className="shade-in fixed inset-0 z-50 flex items-start justify-center bg-ink-950/45 backdrop-blur-[2px] p-4 pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={t("Quick search")} className="window-in w-full max-w-lg bg-cream-50 border border-ink-300 rounded-xl shadow-2xl overflow-hidden text-xs">
        <div className="flex items-center gap-3 px-4 border-b border-cream-300">
          <Search className="w-4 h-4 text-ink-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder={t("Search people or pages...")}
            aria-label={t("Search people or pages")}
            className="flex-1 py-4 bg-transparent outline-none text-sm text-ink-900 placeholder:text-ink-300"
          />
          <kbd className="text-[10px] text-ink-400 border border-cream-300 rounded px-1.5 py-0.5">{t("Esc")}</kbd>
        </div>
        <div className="max-h-[50vh] overflow-y-auto pb-2">
          {results.length === 0 ? (
            <p className="text-center text-ink-400 py-10">{t("Nothing found for “")}{query}”.</p>
          ) : (
            <>
              {renderGroup(t("People"), peopleHits)}
              {renderGroup(t("Pages"), pageHits)}
            </>
          )}
        </div>
        <div className="flex items-center gap-4 px-4 py-2.5 border-t border-cream-300 bg-cream-100/60 text-[10px] text-ink-400">
          <span>{t("↑ ↓ to move")}</span>
          <span>{t("Enter to open")}</span>
          <span className="ms-auto">{t("Ctrl + K anywhere")}</span>
        </div>
      </div>
    </div>
  );
}
