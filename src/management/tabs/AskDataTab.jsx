import AiChat from '../../ai/AiChat';
import { COMPANY, CURRENCY } from '../../lib/config';

const SUGGESTIONS = [
  'Whose visa, passport or contract expires in the next 90 days?',
  'What is our total monthly payroll by department, including allowances?',
  'Who was absent or late most often in the last month?',
  'Who has the most annual leave left, and who has used the most?',
  'Summarise this month for the CEO in five bullet points.'
];

// Owners, the CEO and HR ask questions about company data in plain words.
export default function AskDataTab({ profile }) {
  return (
    <div className="card overflow-hidden h-[calc(100vh-12rem)] min-h-[480px] max-w-5xl">
      <AiChat
        action="ask"
        payload={{ company: COMPANY.name, currency: CURRENCY }}
        storageKey={`hr-ai-ask-${profile?.id}`}
        title="Ask your company data"
        subtitle="Staff, pay, leave, attendance, expiries and requests. Read-only: the AI cannot change anything."
        suggestions={SUGGESTIONS}
        placeholder="e.g. How much did overtime cost last quarter?"
        footnote="Answers come from your live HR records. AI can make mistakes, so check important numbers before acting on them."
      />
    </div>
  );
}
