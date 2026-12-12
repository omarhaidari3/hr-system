import { useRef, useState } from 'react';
import { AlertTriangle, FileSearch, Sparkles, Upload, X } from 'lucide-react';
import { callAI, filesForAI } from '../lib/ai';
import { t } from '../i18n';

// Drop zone: the AI reads passports, Emirates IDs, visas, offer letters and
// contracts, and hands back the fields it found. Nothing is saved until HR saves the form.
export function DocumentDropZone({ onResult }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);

  const read = async (fileList) => {
    const files = [...fileList].slice(0, 6);
    if (!files.length) return;
    setError('');
    setBusy(true);
    try {
      const prepared = await filesForAI(files);
      const result = await callAI('extract', { files: prepared });
      onResult(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="mb-5">
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          read(e.dataTransfer.files);
        }}
        className={`w-full flex items-center gap-4 text-start px-4 py-3.5 rounded-md border-2 border-dashed transition-colors cursor-pointer disabled:cursor-wait ${
          dragging ? 'border-brand-500 bg-brand-50' : 'border-ink-300 bg-cream-100/60 hover:border-brand-400 hover:bg-brand-50/40'
        }`}
      >
        <span className="h-10 w-10 rounded-md bg-ink-900 text-sand-200 flex items-center justify-center shrink-0">
          {busy ? <Sparkles className="w-5 h-5 animate-pulse" /> : <FileSearch className="w-5 h-5" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-ink-900 text-[13px]">{busy ? t("Reading the documents…") : t("Fill from documents with AI")}</span>
          <span className="block text-[11px] text-ink-500">
            {busy ? t("This takes about 10 to 30 seconds.") : t("Drop photos or PDFs of the passport, Emirates ID, visa, offer letter or contract.")}
          </span>
        </span>
        {!busy && <Upload className="w-4 h-4 text-ink-400 shrink-0" />}
      </button>
      <input ref={inputRef} type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={(e) => read(e.target.files)} />
      {error && <p className="mt-2 text-[11px] text-brand-700 bg-brand-50 border border-brand-200 rounded-md px-3 py-2">{error}</p>}
    </div>
  );
}

// What the AI filled in, so HR can check it before saving.
export function AiFillSummary({ summary, onDismiss }) {
  if (!summary) return null;
  return (
    <div className="mb-5 border border-sage-300 bg-sage-50/60 rounded-md p-3.5 text-[11px] text-ink-700">
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold text-ink-900 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-sage-700" />
          {summary.changes.length
            ? t("AI filled {v0} field{v1}{v2}. Please check them.", { v0: summary.changes.length, v1: summary.changes.length === 1 ? '' : 's', v2: summary.documents.length ? ` from: ${summary.documents.join(', ')}` : '' })
            : t("The AI found nothing new to fill in.")}
        </p>
        <button type="button" onClick={onDismiss} aria-label={t("Hide")} className="text-ink-400 hover:text-ink-800 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>
      {summary.changes.length > 0 && (
        <ul className="mt-2 grid sm:grid-cols-2 gap-x-6 gap-y-0.5">
          {summary.changes.map((c) => (
            <li key={c.key} className="flex justify-between gap-3 border-b border-sage-200/70 py-0.5">
              <span className="text-ink-500">{c.label}</span>
              <span className="font-semibold text-ink-900 text-end truncate">
                {c.before && <span className="line-through text-ink-400 font-normal me-1.5">{c.before}</span>}
                {c.after}
              </span>
            </li>
          ))}
        </ul>
      )}
      {summary.warnings.length > 0 && (
        <ul className="mt-2 space-y-1">
          {summary.warnings.map((w) => (
            <li key={w} className="flex gap-1.5 text-sand-800">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" /> {w}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
