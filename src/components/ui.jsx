import { useEffect } from 'react';
import { User, X } from 'lucide-react';
import { buttonClass } from './styles';

// ---- Shared style strings -------------------------------------------------
export const inputClass =
  'w-full bg-cream-50 border border-cream-300 rounded-xl px-3 py-2.5 text-ink-800 placeholder:text-ink-300 outline-none transition focus:bg-white focus:border-brand-400 focus:ring-4 focus:ring-brand-100';

export const tableClass = 'w-full text-left border-collapse text-ink-600 min-w-[700px]';
export const theadRowClass = 'border-b border-cream-300 bg-cream-100/70 text-[10px] font-semibold tracking-[0.08em] text-ink-500 uppercase';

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
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-ink-950/45 backdrop-blur-[3px] p-4 overflow-y-auto"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative bg-cream-50 border border-cream-300 rounded-3xl w-full ${MODAL_SIZES[size]} my-8 text-xs shadow-lift max-h-[92vh] overflow-y-auto`}
      >
        <div className="sticky top-0 z-10 flex justify-between items-start gap-3 px-6 pt-5 pb-4 bg-cream-50/95 backdrop-blur border-b border-cream-300">
          <div>
            <span className="block h-1 w-8 rounded-full bg-brand-600 mb-2.5" />
            <h3 className="font-display font-semibold text-lg text-ink-900 leading-tight">{title}</h3>
            {subtitle && <p className="text-ink-500 mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">
            {actions}
            <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg text-ink-400 hover:text-ink-700 hover:bg-cream-200 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="p-6 space-y-4">{children}</div>
      </div>
    </div>
  );
}

export function ModalFooter({ onCancel, submitLabel = 'Save', busy = false }) {
  return (
    <div className="flex justify-end gap-2 pt-4 border-t border-cream-300">
      <button type="button" onClick={onCancel} className={buttonClass.ghost}>
        Cancel
      </button>
      <button type="submit" disabled={busy} className={buttonClass.primary}>
        {busy ? 'Saving...' : submitLabel}
      </button>
    </div>
  );
}

const STATUS_STYLES = {
  Approved: 'bg-sage-50 text-sage-700 ring-sage-200',
  Declined: 'bg-brand-50 text-brand-700 ring-brand-200',
  Rejected: 'bg-brand-50 text-brand-700 ring-brand-200',
  Pending: 'bg-sand-50 text-sand-700 ring-sand-200'
};
const STATUS_DOTS = { Approved: 'bg-sage-500', Declined: 'bg-brand-500', Rejected: 'bg-brand-500', Pending: 'bg-sand-400' };

export function StatusBadge({ status, label }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ring-1 ring-inset whitespace-nowrap ${
        STATUS_STYLES[status] || 'bg-ink-100 text-ink-600 ring-ink-200'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOTS[status] || 'bg-ink-400'}`} />
      {label || status}
    </span>
  );
}

export function Avatar({ url, name, className = 'h-11 w-11 rounded-2xl' }) {
  if (url) return <img src={url} alt={name || 'Avatar'} className={`${className} object-cover`} />;
  return (
    <div
      className={`${className} bg-gradient-to-br from-sand-200 to-sand-300 text-brand-800 ring-1 ring-inset ring-sand-400/40 font-display font-semibold flex items-center justify-center text-sm shrink-0`}
    >
      {name ? name.charAt(0).toUpperCase() : <User className="w-5 h-5" />}
    </div>
  );
}

export function Card({ title, icon, right, children, className = '' }) {
  return (
    <div className={`card p-5 space-y-4 ${className}`}>
      {(title || right) && (
        <div className="flex justify-between items-center gap-3 border-b border-cream-300 pb-3">
          <h3 className="font-display font-semibold text-[15px] text-ink-900 flex items-center gap-2">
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
    <div className="inline-flex items-center gap-1 bg-cream-200/70 p-1 rounded-xl ring-1 ring-inset ring-cream-300 text-xs">
      {options.map(([id, label]) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
            value === id ? 'bg-white text-ink-900 shadow-sm ring-1 ring-cream-300' : 'text-ink-500 hover:text-ink-800'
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
