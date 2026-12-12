import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Copy, RotateCcw, Sparkles } from 'lucide-react';
import { callAI } from '../lib/ai';
import AiText from './AiText';
import { t } from '../i18n';

const load = (key) => {
  try {
    return JSON.parse(sessionStorage.getItem(key)) || [];
  } catch {
    return [];
  }
};

// A chat with the AI. The conversation is kept for this browser tab only.
export default function AiChat({ action, payload, title, subtitle, suggestions = [], placeholder = t("Ask a question…"), storageKey, footnote }) {
  const [messages, setMessages] = useState(() => load(storageKey));
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-30)));
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, storageKey, busy]);

  const send = async (text) => {
    const question = (text ?? draft).trim();
    if (!question || busy) return;
    const next = [...messages, { role: 'user', content: question }];
    setMessages(next);
    setDraft('');
    setError('');
    setBusy(true);
    try {
      const reply = await callAI(action, { ...payload, messages: next });
      setMessages((list) => [...list, { role: 'assistant', content: reply.text || t("No answer.") }]);
    } catch (err) {
      setError(err.message);
      setMessages(messages); // put the question back so it can be sent again
      setDraft(question);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  };

  const clear = () => {
    setMessages([]);
    setError('');
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="px-5 py-3.5 border-b border-ink-200 bg-cream-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-md bg-ink-900 text-sand-200 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-semibold text-[15px] text-ink-900 truncate">{title}</h3>
            {subtitle && <p className="text-[10px] text-ink-500 truncate">{subtitle}</p>}
          </div>
        </div>
        {messages.length > 0 && (
          <button onClick={clear} className="text-[11px] font-semibold text-ink-500 hover:text-ink-900 flex items-center gap-1 cursor-pointer">
            <RotateCcw className="w-3.5 h-3.5" />{' '}{t("New chat")}
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4 bg-cream-50 ruled">
        {messages.length === 0 && !busy && (
          <div className="max-w-md mx-auto text-center pt-6">
            <p className="font-display text-lg text-ink-900 mb-1">{t("What would you like to know?")}</p>
            <p className="text-xs text-ink-500 mb-5">{t("Try one of these, or type your own question.")}</p>
            <div className="flex flex-col gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="text-start text-[13px] px-3.5 py-2.5 rounded-md border border-ink-200 bg-cream-50 hover:border-brand-400 hover:bg-brand-50/50 text-ink-700 cursor-pointer transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) =>
          m.role === 'user' ? (
            <div key={i} className="flex justify-end">
              <div dir="auto" className="max-w-[85%] bg-brand-600 text-cream-50 px-3.5 py-2 rounded-md rounded-ee-sm text-[13px] whitespace-pre-wrap">
                {m.content}
              </div>
            </div>
          ) : (
            <div key={i} className="flex gap-2.5 group">
              <div className="h-7 w-7 rounded-md bg-ink-900 text-sand-200 flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 min-w-0 max-w-[92%] bg-cream-50 border border-ink-200 rounded-md px-3.5 py-2">
                <AiText text={m.content} />
                <button
                  onClick={() => navigator.clipboard?.writeText(m.content)}
                  className="mt-1 text-[10px] text-ink-400 hover:text-ink-800 flex items-center gap-1 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Copy className="w-3 h-3" />{' '}{t("Copy")}
                </button>
              </div>
            </div>
          )
        )}

        {busy && (
          <div className="flex gap-2.5 items-center text-xs text-ink-500">
            <div className="h-7 w-7 rounded-md bg-ink-900 text-sand-200 flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            </div>
            {t("Thinking…")}
          </div>
        )}
        {error && <p className="text-xs text-brand-700 bg-brand-50 border border-brand-200 rounded-md px-3 py-2">{error}</p>}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="border-t border-ink-200 bg-cream-100 p-3"
      >
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            dir="auto"
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={placeholder}
            maxLength={2000}
            className="flex-1 resize-none max-h-32 bg-cream-50 border border-ink-300 rounded-md px-3 py-2 text-[13px] focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
          <button
            type="submit"
            disabled={busy || !draft.trim()}
            aria-label={t("Send")}
            className="h-9 w-9 rounded-md bg-brand-600 text-cream-50 border border-brand-800 flex items-center justify-center disabled:opacity-40 cursor-pointer hover:bg-brand-700"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
        {footnote && <p className="text-[10px] text-ink-400 mt-1.5 px-1">{footnote}</p>}
      </form>
    </div>
  );
}
