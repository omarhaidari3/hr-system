import { useEffect } from 'react';
import { User, X } from 'lucide-react';
import { buttonClass } from './styles';
import { t } from '../i18n';

// ---- Shared style strings -------------------------------------------------
export const inputClass =
  'w-full bg-white border border-ink-300 rounded-lg px-3 py-2.5 text-ink-800 placeholder:text-ink-400 outline-none transition-shadow shadow-xs focus:border-brand-500 focus:ring-4 focus:ring-brand-100';

export const tableClass = 'w-full text-start border-collapse text-ink-600 min-w-[700px]';
export const theadRowClass = 'border-b-2 border-ink-800/80 bg-cream-100 text-[11px] font-semibold text-ink-700';

// ---- Components -----------------------------------------------------------
export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="text-ink-600 block mb-1.5 font-semibold">{label}</span>
      {children}
      {hint && <span className="text-[10px] text-ink-400 block mt-1">{hint}</span>}
    </label>
  );
}

const MODAL_SIZES = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-xl', xl: 'max-w-3xl' };

// Pop-up window. Closes with Escape, the X button, or a click outside.
export function Modal({ title, subtitle, onClose, size = 'md', actions, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="shade-in fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink-950/45 backdrop-blur-[2px] sm:p-4 overflow-y-auto"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`window-in as-sheet relative bg-cream-50 sm:border border-ink-300 rounded-t-3xl sm:rounded-xl w-full ${MODAL_SIZES[size]} sm:my-8 text-xs shadow-xl max-h-[92dvh] sm:max-h-[92vh] overflow-y-auto pb-[env(safe-area-inset-bottom)]`}
      >
        <div className="sticky top-0 z-10 flex justify-between items-start gap-3 px-5 sm:px-6 pt-5 pb-4 bg-cream-50 border-b border-ink-200">
          <span className="sm:hidden absolute top-2 inset-x-0 mx-auto h-1 w-10 rounded-full bg-ink-200" aria-hidden="true" />
          <div>
                        <h3 className="font-display font-semibold text-xl text-ink-900 leading-tight">{title}</h3>
            {subtitle && <p className="text-ink-500 mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">
            {actions}
            <button onClick={onClose} aria-label={t("Close")} className="p-1.5 rounded-md text-ink-400 hover:text-ink-700 hover:bg-cream-200 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="p-6 space-y-4">{children}</div>
      </div>
    </div>
  );
}

export function ModalFooter({ onCancel, submitLabel = t("Save"), busy = false }) {
  return (
    <div className="flex justify-end gap-2 pt-4 border-t border-cream-300">
      <button type="button" onClick={onCancel} className={buttonClass.ghost}>
        {t("Cancel")}
      </button>
      <button type="submit" disabled={busy} className={buttonClass.primary}>
        {busy ? t("Saving...") : submitLabel}
      </button>
    </div>
  );
}

const STATUS_STYLES = {
  Approved: 'bg-sage-50 text-sage-800 border-sage-500',
  Declined: 'bg-brand-50 text-brand-700 border-brand-500',
  Rejected: 'bg-brand-50 text-brand-700 border-brand-500',
  Pending: 'bg-sand-50 text-sand-800 border-sand-400'
};
// Looks like an ink stamp on paper.
export function StatusBadge({ status, label }) {
  return <span className={`stamp whitespace-nowrap ${STATUS_STYLES[status] || 'bg-ink-50 text-ink-600 border-ink-300'}`}>{t(label || status)}</span>;
}

export function Avatar({ url, name, className = 'h-11 w-11 rounded-2xl' }) {
  if (url) return <img src={url} alt={name || t("Avatar")} className={`${className} object-cover`} />;
  return (
    <div
      className={`${className} bg-sand-200 text-brand-800 border border-sand-400/60 font-display font-semibold flex items-center justify-center text-sm shrink-0`}
    >
      {name ? name.charAt(0).toUpperCase() : <User className="w-5 h-5" />}
    </div>
  );
}

export function Card({ title, icon, right, children, className = '' }) {
  return (
    <div className={`card p-5 space-y-4 ${className}`}>
      {(title || right) && (
        <div className="flex justify-between items-center gap-3 border-b border-ink-200 pb-3">
          <h3 className="font-display font-semibold text-base text-ink-900 flex items-center gap-2">
            {icon}
            {title}
          </h3>
          {right}
        </div>
      )}
      {children}
    </div>
  );
}

export function EmptyRow({ colSpan, children }) {
  return (
    <tr>
      <td colSpan={colSpan} className="text-center py-12 text-ink-400">
        {children}
      </td>
    </tr>
  );
}

// Segmented filter control (Pending / Approved / ...)
export function Segmented({ options, value, onChange }) {
  return (
    <div className="inline-flex items-stretch border border-ink-300 rounded-md overflow-hidden text-xs bg-cream-50 divide-x divide-ink-300">
      {options.map(([id, label]) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={`px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
            value === id ? 'bg-ink-800 text-cream-50' : 'text-ink-600 hover:bg-cream-200'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

// Table wrapper with the shared card look
export function TableCard({ children }) {
  return <div className="card overflow-x-auto text-xs">{children}</div>;
}
