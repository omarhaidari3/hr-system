// Shared button styles. Flat ink colours with a firm edge, like a printed form.
const base = 'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md font-semibold border transition-colors cursor-pointer disabled:opacity-60 active:translate-y-px';

export const buttonClass = {
  primary: `${base} text-cream-50 bg-brand-600 border-brand-800 hover:bg-brand-700 shadow-[0_2px_0_var(--color-brand-900)] active:shadow-none`,
  success: `${base} text-cream-50 bg-sage-600 border-sage-800 hover:bg-sage-700 shadow-[0_2px_0_var(--color-sage-900)] active:shadow-none`,
  secondary: `${base} text-ink-800 bg-cream-50 border-ink-300 hover:bg-cream-200 hover:border-ink-400`,
  danger: `${base} text-brand-700 bg-cream-50 border-brand-300 hover:bg-brand-50`,
  ghost: 'inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-md font-semibold text-ink-600 hover:text-ink-900 hover:bg-cream-200 transition-colors cursor-pointer'
};

// Small table buttons
const small = 'px-3 py-1.5 rounded-md font-semibold border transition-colors cursor-pointer disabled:opacity-60';
export const smallButton = {
  primary: `${small} text-cream-50 bg-brand-600 border-brand-800 hover:bg-brand-700`,
  approve: `${small} text-cream-50 bg-sage-600 border-sage-800 hover:bg-sage-700`,
  decline: `${small} text-brand-700 bg-cream-50 border-brand-300 hover:bg-brand-50`,
  neutral: `${small} text-ink-700 bg-cream-50 border-ink-300 hover:bg-cream-200`,
  warn: `${small} text-sand-800 bg-sand-50 border-sand-300 hover:bg-sand-100`
};
