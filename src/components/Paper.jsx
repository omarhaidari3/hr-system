import { COMPANY } from '../lib/config';
import { paperSettings, useCompanyFile } from '../lib/paper';

// Shared parts of every printed paper (payslips, letters, receipts).

const exact = { printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' };

// The outer sheet. `settings` lets the design page preview unsaved choices.
export function PaperSheet({ settings, className = '', children }) {
  const { layout } = settings || paperSettings();
  const frame = {
    classic: 'bg-white border border-ink-200 rounded-md',
    modern: 'bg-white border border-ink-200 rounded-2xl overflow-hidden shadow-card',
    minimal: 'bg-white border border-ink-200'
  }[layout];
  return (
    <div dir="ltr" lang="en" className={`print-area relative p-7 sm:p-10 text-ink-800 leading-relaxed ${frame} ${className}`}>
      {layout === 'classic' && <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-brand-700" style={exact} />}
      {children}
    </div>
  );
}

// Company name, logo and address on the left, `right` (title, dates…) on the right.
export function PaperHeader({ settings, right, showRegistration = false }) {
  const { layout } = settings || paperSettings();
  const registration = showRegistration && (COMPANY.license || COMPANY.trn) && (
    <p className="text-[11px] opacity-80">
      {COMPANY.license && <>Commercial License: {COMPANY.license}</>}
      {COMPANY.license && COMPANY.trn && ' • '}
      {COMPANY.trn && <>TRN: {COMPANY.trn}</>}
    </p>
  );

  if (layout === 'modern') {
    return (
      <header className="-mx-7 sm:-mx-10 -mt-7 sm:-mt-10 mb-2 px-7 sm:px-10 py-6 bg-brand-700 text-white flex flex-wrap justify-between items-center gap-4" style={exact}>
        <div className="flex items-center gap-3">
          {COMPANY.logo_url && <img src={COMPANY.logo_url} alt="" className="h-14 w-14 rounded-xl bg-white p-1.5 object-contain shrink-0" />}
          <div>
            <h2 className="font-display text-2xl font-semibold">{COMPANY.name}</h2>
            <p className="text-[11px] opacity-80">{COMPANY.address}</p>
            {registration}
          </div>
        </div>
        <div className="text-end [&_*]:!text-white">{right}</div>
      </header>
    );
  }

  if (layout === 'minimal') {
    return (
      <header className="flex flex-wrap justify-between items-start gap-4 border-b border-ink-300 pb-4">
        <div className="flex items-center gap-3">
          {COMPANY.logo_url && <img src={COMPANY.logo_url} alt="" className="h-10 w-10 object-contain shrink-0" />}
          <div className="text-ink-600">
            <h2 className="font-display text-xl font-semibold text-ink-900">{COMPANY.name}</h2>
            <p className="text-[11px]">{COMPANY.address}</p>
            {registration}
          </div>
        </div>
        <div className="text-end">{right}</div>
      </header>
    );
  }

  return (
    <header className="flex flex-wrap justify-between items-start gap-4 border-b-2 border-ink-800 pb-4">
      <div className="flex items-center gap-3">
        {COMPANY.logo_url && <img src={COMPANY.logo_url} alt="" className="h-12 w-12 object-contain shrink-0" />}
        <div className="text-ink-500">
          <h2 className="font-display text-2xl font-semibold text-brand-800">{COMPANY.name}</h2>
          <p className="text-[11px]">{COMPANY.address}</p>
          {registration}
        </div>
      </div>
      <div className="text-end">{right}</div>
    </header>
  );
}

// Signature, name, title and stamp. `final` = the paper is issued/approved;
// before that a "draft" box shows where they will go.
// `receiver` adds a line for the employee to sign (receipts).
export function SignOff({ settings, final = true, fallbackTitle = 'Human Resources Department', receiver = null }) {
  const s = settings || paperSettings();
  const signature = useCompanyFile(final ? s.signature_path : '');
  const stamp = useCompanyFile(final ? s.stamp_path : '');

  return (
    <div className="pt-6 flex flex-wrap justify-between items-end gap-6 border-t border-ink-200">
      <div className="flex items-end gap-8 flex-wrap">
        <div className="min-w-[180px]">
          <div className="h-16 flex items-end">{signature && <img src={signature} alt="" className="max-h-16 max-w-[200px] object-contain" />}</div>
          <div className="border-t border-ink-500 pt-1.5 space-y-0.5">
            <p className="font-bold text-ink-900">{s.signer_name || fallbackTitle}</p>
            <p className="text-xs text-ink-500">{s.signer_name ? s.signer_title || COMPANY.name : COMPANY.name}</p>
          </div>
        </div>
        {receiver && (
          <div className="min-w-[180px]">
            <div className="h-16" />
            <div className="border-t border-ink-500 pt-1.5 space-y-0.5">
              <p className="font-bold text-ink-900">{receiver}</p>
              <p className="text-xs text-ink-500">Received by (signature)</p>
            </div>
          </div>
        )}
      </div>
      {final ? (
        s.stamp_path && (stamp ? <img src={stamp} alt="" className="h-28 w-28 object-contain opacity-95 shrink-0" /> : <span className="h-28 w-28" />)
      ) : (
        <div className="text-center p-3 border-2 border-dashed border-ink-300 rounded-xl w-36 shrink-0">
          <span className="text-[10px] text-ink-400 uppercase font-bold tracking-wider block">Official stamp</span>
          <div className="h-10 flex items-center justify-center text-ink-400 font-display italic text-xs">Draft</div>
        </div>
      )}
    </div>
  );
}

// The company's own note at the bottom of every paper (if any), then `children`.
export function PaperFooter({ settings, children }) {
  const s = settings || paperSettings();
  if (!s.footer && !children) return null;
  return (
    <div className="text-[10.5px] text-ink-400 border-t border-ink-200 pt-3 space-y-1">
      {children && <p>{children}</p>}
      {s.footer && <p className="whitespace-pre-line">{s.footer}</p>}
    </div>
  );
}
