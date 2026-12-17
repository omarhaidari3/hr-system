import { useState } from 'react';
import { Copy, PenLine, Printer, Sparkles } from 'lucide-react';
import { callAI } from '../../lib/ai';
import { COMPANY } from '../../lib/config';
import { useToast } from '../../components/toastContext';
import { Card, Field, inputClass } from '../../components/ui';
import { buttonClass } from '../../components/styles';
import { t } from '../../i18n';

const KINDS = [
  { value: 'Job offer letter', hint: t("Position, start date, salary and allowances, probation, working hours.") },
  { value: 'Warning letter', hint: t("What happened, when, which rule was broken, what must change.") },
  { value: 'Announcement to all staff', hint: t("What, when, who it affects, what they need to do.") },
  { value: 'Salary certificate', hint: t("Who it is addressed to (bank, embassy) and why.") },
  { value: 'Experience / service letter', hint: t("Dates of service and role; anything to highlight.") },
  { value: 'Contract renewal or end notice', hint: t("Renewing or ending, new dates and terms, notice period.") },
  { value: 'Reply to an employee', hint: t("Paste or summarise their message, and what you want to say.") },
  { value: 'Other', hint: t("Describe what you need.") }
];
const LANGUAGES = ['English', 'Arabic', 'English and Arabic'];
const TONES = ['Professional', 'Warm', 'Firm'];

// A row of joined buttons. type="button" so choosing one never submits the form.
function Choice({ label, options, value, onChange }) {
  return (
    <div>
      <span className="text-ink-600 block mb-1.5 font-semibold">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex border border-ink-300 rounded-md overflow-hidden bg-cream-50 divide-x divide-ink-300">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={value === o}
            onClick={() => onChange(o)}
            className={`flex-1 px-2 py-1.5 font-semibold transition-colors cursor-pointer ${value === o ? 'bg-ink-800 text-cream-50' : 'text-ink-600 hover:bg-cream-200'}`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

// Drafts HR letters and messages for review. Nothing is sent automatically.
export default function WriterTab({ data }) {
  const showToast = useToast();
  const [kind, setKind] = useState(KINDS[0].value);
  const [employeeId, setEmployeeId] = useState('');
  const [details, setDetails] = useState('');
  const [language, setLanguage] = useState('English');
  const [tone, setTone] = useState('Professional');
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState(null);

  const people = data.employees.filter((e) => e.is_activated !== false);
  const hint = KINDS.find((k) => k.value === kind)?.hint;

  const generate = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const reply = await callAI('write', {
        kind,
        employee_id: employeeId || undefined,
        details,
        language,
        tone,
        company: { name: COMPANY.name, address: COMPANY.address, country: COMPANY.country }
      });
      setDraft({ subject: reply.subject || kind, body: reply.body || '' });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const copy = () => {
    navigator.clipboard?.writeText(`${draft.subject}\n\n${draft.body}`);
    showToast(t("Copied. Paste it into an email, chat or document."));
  };

  return (
    <div className="grid lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] gap-6 items-start">
      <Card title={t("What do you need?")} icon={<PenLine className="w-4 h-4" />}>
        <form onSubmit={generate} className="space-y-4 text-xs">
          <Field label={t("Type")}>
            <select value={kind} onChange={(e) => setKind(e.target.value)} className={inputClass}>
              {KINDS.map((k) => <option key={k.value}>{k.value}</option>)}
            </select>
          </Field>
          <Field label={t("About (optional)")}>
            <select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} className={inputClass}>
              <option value="">{t("No specific person")}</option>
              {people.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.role || p.department}</option>)}
            </select>
          </Field>
          <Field label={t("Details")} hint={hint}>
            <textarea
              dir="auto"
              rows={6}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={4000}
              className={`${inputClass} resize-y`}
              placeholder={t("Write the key facts in any order. The AI turns them into a proper text.")}
            />
          </Field>
          <Choice label={t("Language")} options={LANGUAGES} value={language} onChange={setLanguage} />
          <Choice label={t("Tone")} options={TONES} value={tone} onChange={setTone} />
          <button type="submit" disabled={busy || (!details.trim() && !employeeId)} className={`${buttonClass.primary} w-full`}>
            <Sparkles className={`w-4 h-4 ${busy ? 'animate-pulse' : ''}`} /> {busy ? t("Writing…") : draft ? t("Write again") : t("Write draft")}
          </button>
          <p className="text-[10px] text-ink-400">{t("The AI only drafts. Read it, fix anything that is wrong, then send it yourself.")}</p>
        </form>
      </Card>

      {draft ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button onClick={copy} className={`${buttonClass.secondary} text-xs`}>
              <Copy className="w-4 h-4" />{' '}{t("Copy")}
            </button>
            <button onClick={() => window.print()} className={`${buttonClass.primary} text-xs`}>
              <Printer className="w-4 h-4" />{' '}{t("Print on letterhead")}
            </button>
          </div>
          <div className="print-area bg-white border border-ink-200 rounded-md p-8 sm:p-10 text-[13px] text-ink-800 space-y-5">
            <div className="border-b-2 border-ink-800 pb-3 flex justify-between gap-4">
              <div>
                <p className="font-display text-lg font-semibold text-ink-900">{COMPANY.name}</p>
                <p className="text-[10px] text-ink-500">{COMPANY.address}</p>
              </div>
              {COMPANY.license && <p className="text-[10px] text-ink-500 text-end">{t("Licence")}{' '}{COMPANY.license}</p>}
            </div>
            <input
              dir="auto"
              value={draft.subject}
              onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
              className="w-full font-display font-semibold text-[15px] text-ink-900 bg-transparent border-b border-dashed border-ink-200 focus:outline-none focus:border-brand-500 print:border-0"
              aria-label={t("Subject")}
            />
            <textarea
              dir="auto"
              value={draft.body}
              onChange={(e) => setDraft({ ...draft, body: e.target.value })}
              rows={Math.max(14, draft.body.split('\n').length + 2)}
              className="w-full bg-transparent leading-relaxed resize-none focus:outline-none print:hidden"
              aria-label={t("Text")}
            />
            <div dir="auto" className="hidden print:block whitespace-pre-wrap leading-relaxed">{draft.body}</div>
          </div>
          <p className="text-[10px] text-ink-400 text-end">{t("Click the text to edit it before copying or printing.")}</p>
        </div>
      ) : (
        <div className="border-2 border-dashed border-ink-200 rounded-md p-10 text-center text-ink-400 text-xs">
          <PenLine className="w-6 h-6 mx-auto mb-2 text-ink-300" />
          {t("Your draft appears here. You can edit it, copy it or print it on the company letterhead.")}
        </div>
      )}
    </div>
  );
}
