// Shared button styles: flat, with a light shadow.
const base = 'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold border transition-[color,background-color,border-color,transform] duration-150 enabled:active:scale-[0.97] cursor-pointer disabled:opacity-60 shadow-xs';

export const buttonClass = {
  primary: `${base} text-white bg-brand-600 border-brand-600 hover:bg-brand-700 hover:border-brand-700`,
  success: `${base} text-white bg-sage-600 border-sage-600 hover:bg-sage-700 hover:border-sage-700`,
  secondary: `${base} text-ink-700 bg-white border-ink-300 hover:bg-ink-50 hover:text-ink-900`,
  danger: `${base} text-danger-700 bg-white border-danger-300 hover:bg-danger-50`,
  ghost: 'inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-md font-semibold text-ink-600 hover:text-ink-900 hover:bg-cream-200 transition-[color,background-color,transform] duration-150 active:scale-[0.97] cursor-pointer'
};

// Small table buttons
const small = 'px-3 py-1.5 rounded-lg font-semibold border transition-[color,background-color,border-color,transform] duration-150 enabled:active:scale-[0.96] cursor-pointer disabled:opacity-60';
export const smallButton = {
  primary: `${small} text-white bg-brand-600 border-brand-600 hover:bg-brand-700`,
  approve: `${small} text-white bg-sage-600 border-sage-600 hover:bg-sage-700`,
  decline: `${small} text-danger-700 bg-white border-danger-300 hover:bg-danger-50`,
  neutral: `${small} text-ink-700 bg-white border-ink-300 hover:bg-ink-50`,
  warn: `${small} text-sand-800 bg-sand-50 border-sand-300 hover:bg-sand-100`
};
