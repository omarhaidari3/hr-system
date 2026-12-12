import { Languages } from 'lucide-react';
import { LANGUAGES, lang, setLanguage } from '.';

// One button: shows the other language and switches to it.
export default function LanguageSwitch({ onDark = false, className = '' }) {
  const other = LANGUAGES.find((l) => l.code !== lang);
  return (
    <button
      type="button"
      onClick={() => setLanguage(other.code)}
      title={other.label}
      aria-label={other.label}
      lang={other.code}
      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
        onDark ? 'text-cream-100 hover:bg-white/10' : 'bg-white border border-ink-300 text-ink-700 hover:border-ink-400'
      } ${className}`}
    >
      <Languages className="w-4 h-4" />
      <span>{other.label}</span>
    </button>
  );
}
