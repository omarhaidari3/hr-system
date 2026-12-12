import { useState } from 'react';
import { Search } from 'lucide-react';
import ChatPanel from '../../components/ChatPanel';
import { t } from '../../i18n';

export default function ChatTab({ data, profile }) {
  const [selectedId, setSelectedId] = useState(null);
  const [query, setQuery] = useState('');
  const people = data.employees.filter((e) => String(e.id) !== String(profile.id));
  const q = query.trim().toLowerCase();
  const visible = q ? people.filter((e) => `${e.name} ${e.emp_code}`.toLowerCase().includes(q)) : people;
  const selected = people.find((e) => e.id === selectedId);

  return (
    <div className="flex h-[75vh] card overflow-hidden">
      <div className={`w-full sm:w-72 border-e border-cream-300 flex-col bg-cream-50 ${selected ? 'hidden sm:flex' : 'flex'}`}>
        <div className="p-3 border-b border-cream-300 relative">
          <Search className="w-3.5 h-3.5 text-ink-400 absolute start-5.5 top-5.5" />
          <input
            type="search"
            aria-label={t("Search staff")}
            placeholder={t("Search staff...")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full ps-8 pe-3 py-2 text-xs bg-white border border-cream-300 rounded-xl outline-none focus:border-brand-400"
          />
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-cream-300">
          {visible.map((e) => (
            <button
              key={e.id}
              onClick={() => setSelectedId(e.id)}
              className={`w-full p-3.5 text-start transition cursor-pointer ${selectedId === e.id ? 'bg-cream-100 border-s-4 border-brand-600' : 'hover:bg-white'}`}
            >
              <p className="text-xs font-bold text-ink-900 truncate">{e.name}</p>
              <span className="text-[10px] text-brand-600 font-mono">{e.emp_code}</span>
            </button>
          ))}
        </div>
      </div>

      {selected ? (
        <ChatPanel
          key={selected.id}
          employeeId={selected.id}
          side="HR"
          senderName={profile.name}
          emptyText={t("No messages yet with {v0}.", { v0: selected.name })}
          header={
            <div className="flex items-center gap-3">
              <button onClick={() => setSelectedId(null)} className="sm:hidden text-brand-600 font-semibold text-xs">
                {t("← Back")}
              </button>
              <div>
                <h4 className="font-display font-semibold text-[15px] text-ink-900">{selected.name}</h4>
                <span className="text-[10px] text-ink-400 font-mono">
                  {selected.emp_code} • {selected.role}
                </span>
              </div>
            </div>
          }
        />
      ) : (
        <div className="flex-1 hidden sm:flex items-center justify-center text-xs text-ink-400">{t("Choose someone to message.")}</div>
      )}
    </div>
  );
}
