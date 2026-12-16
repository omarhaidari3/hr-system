import { COMPANY, formatMoney } from '../lib/config';

// The printable company letter. Used by HR (to review before issuing) and by
// the employee (to print once approved), so both always see the same letter.
// `doc` = official_documents row, `employee` = employees row.
export default function OfficialLetter({ doc, employee }) {
  const name = employee?.name || doc.employee_name;
  const role = employee?.role || 'Staff Member';
  const department = employee?.department || '--';
  const salary = formatMoney(employee?.salary);
  // Drafts (not yet approved) show today's date.
  const issuedOn = (doc.approved_at ? new Date(doc.approved_at) : new Date()).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div dir="ltr" lang="en" className="print-area relative overflow-hidden p-8 sm:p-12 bg-white border border-cream-300 rounded-2xl shadow-card space-y-6 text-ink-800 text-[13px] leading-relaxed">
      <span aria-hidden className="absolute inset-x-0 top-0 h-2 bg-brand-700" style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }} />
      <div className="flex justify-between items-start gap-4 border-b-2 border-sand-300 pb-4">
        <div className="flex items-start gap-3">
          {COMPANY.logo_url && <img src={COMPANY.logo_url} alt="" className="h-12 w-12 object-contain shrink-0" />}
          <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-brand-800">{COMPANY.name}</h2>
          <p className="text-[11px] text-ink-500">{COMPANY.address}</p>
          <p className="text-[11px] text-ink-500">
            Commercial License: {COMPANY.license} • TRN: {COMPANY.trn}
          </p>
          </div>
        </div>
        <div className="text-end shrink-0">
          <span className="font-mono text-xs font-bold text-ink-400">
            REF: {doc.ref_number || 'Assigned on approval'}
          </span>
          <p className="text-xs text-ink-600 mt-1">Date: {issuedOn}</p>
        </div>
      </div>

      <div>
        <p className="font-bold text-ink-900">{doc.addressed_to || 'To Whom It May Concern'}</p>
        <p className="text-ink-500">{COMPANY.country}</p>
      </div>

      <div className="text-center py-2">
        <h3 className="font-display text-lg font-semibold text-ink-900 tracking-wide">{doc.doc_type}</h3>
        <span className="block mx-auto mt-2 h-0.5 w-16 bg-sand-300" />
      </div>

      {doc.doc_type === 'Salary Certificate' && (
        <div className="space-y-4">
          <p>
            This is to formally certify that <strong>{name}</strong>, holder of Passport No.{' '}
            <strong>{employee?.passport_number || 'N/A'}</strong> (National ID: <strong>{employee?.national_id || 'N/A'}</strong>), is
            currently employed with {COMPANY.name} as a full-time <strong>{role}</strong> in the <strong>{department}</strong>{' '}
            department.
          </p>
          <div className="bg-cream-50 p-4 rounded-xl border border-cream-300 font-mono text-xs space-y-1.5">
            <div className="flex justify-between">
              <span>Basic Monthly Salary:</span>
              <strong className="text-ink-900">{salary}</strong>
            </div>
            <div className="flex justify-between border-t border-ink-200 pt-1.5 text-ink-900 font-bold">
              <span>Total Monthly Remuneration:</span>
              <span>{salary}</span>
            </div>
          </div>
          <p>This certificate is issued at the request of the employee without any financial liability on the part of {COMPANY.name}.</p>
        </div>
      )}

      {doc.doc_type === 'Salary Transfer Letter' && (
        <div className="space-y-4">
          <p>
            We hereby confirm that <strong>{name}</strong> is employed with {COMPANY.name} as <strong>{role}</strong> with a monthly
            salary of <strong>{salary}</strong>.
          </p>
          <div className="bg-cream-50 p-4 rounded-xl border border-cream-300 font-mono text-xs space-y-1">
            <p>
              <strong>Beneficiary:</strong> {name}
            </p>
            <p>
              <strong>Bank:</strong> {doc.bank_name || '--'}
            </p>
            <p>
              <strong>IBAN:</strong> {doc.iban_number || '--'}
            </p>
          </div>
          <p>We confirm that the monthly salary will be transferred directly to the bank account above.</p>
        </div>
      )}

      {doc.doc_type === 'No Objection Certificate (NOC)' && (
        <div className="space-y-4">
          <p>
            This is to confirm that {COMPANY.name} has <strong>no objection</strong> to our employee, <strong>{name}</strong> (
            {role}), regarding:
          </p>
          <div className="p-3.5 bg-brand-50/50 border border-brand-200 rounded-xl font-semibold text-brand-900">
            “{doc.purpose || '--'}”
          </div>
          <p>The employee remains under our active employment and sponsorship.</p>
        </div>
      )}

      {doc.doc_type === 'Employment Certificate' && (
        <p>
          This letter certifies that <strong>{name}</strong> (Employee Code: <strong>{employee?.emp_code || '--'}</strong>) is
          currently an active employee of {COMPANY.name} as <strong>{role}</strong> in the <strong>{department}</strong> department.
        </p>
      )}

      {doc.doc_type === 'Experience Certificate' && (
        <div className="space-y-4">
          <p>
            This is to certify that <strong>{name}</strong> has served at {COMPANY.name} in the role of <strong>{role}</strong>.
          </p>
          <p>During their tenure, they demonstrated professionalism and dedication. We wish them every success in the future.</p>
        </div>
      )}

      <div className="pt-8 flex justify-between items-end border-t border-cream-300">
        <div className="space-y-1">
          <p className="font-bold text-ink-900">Human Resources Department</p>
          <p className="text-xs text-ink-500">{COMPANY.name}</p>
        </div>
        {doc.status === 'Approved' ? (
          <div className="h-28 w-28 rounded-full border-[3px] border-double border-brand-700/70 text-brand-700/80 flex flex-col items-center justify-center -rotate-12 text-center">
            <span className="text-[8px] font-bold uppercase tracking-[0.14em] leading-tight px-2">{COMPANY.name}</span>
            <span className="my-1 h-px w-14 bg-brand-700/50" />
            <span className="font-display text-sm font-semibold">Certified</span>
            <span className="text-[8px] uppercase tracking-[0.14em]">HR Dept.</span>
          </div>
        ) : (
          <div className="text-center p-3 border-2 border-dashed border-cream-400 rounded-2xl w-36">
            <span className="text-[10px] text-ink-400 uppercase font-bold tracking-wider block">Official stamp</span>
            <div className="h-10 flex items-center justify-center text-ink-400 font-display italic text-xs">Draft</div>
          </div>
        )}
      </div>
    </div>
  );
}
