
// Two languages: English (the text in the code) and Arabic (looked up in ar.js).
// The language is picked once when the app loads; switching reloads the page,
// so every screen, list and message is drawn again in the new language.
export const LANGUAGES = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'ar', label: 'العربية', short: 'ع' }
];

const KEY = 'hr-language';
const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
export const lang = stored === 'ar' || stored === 'en' ? stored : 'en';
export const isRtl = lang === 'ar';
// Dates and month names in the chosen language, always with 0-9 digits.
export const LOCALE = isRtl ? 'ar-AE-u-nu-latn' : 'en-GB';

if (typeof document !== 'undefined') {
  document.documentElement.lang = lang;
  document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
}

// The Arabic words are only downloaded for people using Arabic (see main.jsx).
let AR = {};
export function loadArabicWords(words) {
  AR = words;
}

export function setLanguage(code) {
  if (code === lang) return;
  localStorage.setItem(KEY, code);
  window.location.reload();
}

/**
 * Translate a piece of English text. Values in {curly} braces are filled in:
 *   t('{n} days left', { n: 4 })
 * Text with no Arabic yet is shown in English.
 */
export function t(text, values) {
  let out = (lang === 'ar' && AR[text]) || text;
  if (values) out = out.replace(/\{(\w+)\}/g, (m, k) => (values[k] ?? m));
  return out;
}
