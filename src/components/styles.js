// Shared button styles (brand palette)
export const buttonClass = {
  primary:
    'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-semibold text-white bg-gradient-to-b from-brand-500 to-brand-700 shadow-sm shadow-brand-900/20 ring-1 ring-inset ring-white/10 hover:from-brand-600 hover:to-brand-800 active:translate-y-px transition cursor-pointer disabled:opacity-60',
  success:
    'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-semibold text-white bg-gradient-to-b from-sage-500 to-sage-700 shadow-sm shadow-sage-900/20 ring-1 ring-inset ring-white/10 hover:from-sage-600 hover:to-sage-800 active:translate-y-px transition cursor-pointer disabled:opacity-60',
  secondary:
    'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-semibold text-ink-700 bg-white border border-cream-300 shadow-sm hover:bg-cream-100 hover:border-cream-400 active:translate-y-px transition cursor-pointer disabled:opacity-60',
  danger:
    'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-semibold text-brand-700 bg-white border border-brand-200 hover:bg-brand-50 active:translate-y-px transition cursor-pointer disabled:opacity-60',
  ghost: 'inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg font-semibold text-ink-500 hover:text-ink-800 hover:bg-cream-100 transition cursor-pointer'
};

// Small table buttons
export const smallButton = {
  primary: 'px-3 py-1.5 rounded-lg font-semibold text-white bg-brand-600 hover:bg-brand-700 shadow-sm transition cursor-pointer disabled:opacity-60',
  approve: 'px-3 py-1.5 rounded-lg font-semibold text-white bg-sage-600 hover:bg-sage-700 shadow-sm transition cursor-pointer disabled:opacity-60',
  decline: 'px-3 py-1.5 rounded-lg font-semibold text-brand-700 bg-white border border-brand-200 hover:bg-brand-50 transition cursor-pointer disabled:opacity-60',
  neutral: 'px-3 py-1.5 rounded-lg font-semibold text-ink-700 bg-cream-100 hover:bg-cream-200 border border-cream-300 transition cursor-pointer disabled:opacity-60',
  warn: 'px-3 py-1.5 rounded-lg font-semibold text-sand-800 bg-sand-50 hover:bg-sand-100 border border-sand-200 transition cursor-pointer disabled:opacity-60'
};
