// Wasl's logo: the Arabic letter و (waw), the first letter of وصل and the word
// for "and", the letter that connects. The same drawing is public/favicon.svg.
//
// variant "solid": deep red square, cream letter (on light backgrounds)
// variant "light": soft white square, white letter (on the red side panels)
export function WaslMark({ className = 'h-9 w-9', variant = 'solid' }) {
  const solid = variant === 'solid';
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill={solid ? 'var(--color-brand-700)' : 'rgb(255 255 255 / 0.12)'} />
      <path
        d="M27.5 24.6a6.6 6.6 0 1 1 6.6-6.6c0 11.2-6.4 19.4-18.6 20.2"
        fill="none"
        stroke={solid ? '#F7F2EB' : '#ffffff'}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// The logo with the name beside it.
export function WaslLogo({ variant = 'solid', size = 'md', sub }) {
  const mark = size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';
  return (
    <span className="flex items-center gap-2.5">
      <WaslMark className={`${mark} shrink-0`} variant={variant} />
      <span className="leading-tight">
        <span className={`block font-semibold tracking-tight ${size === 'lg' ? 'text-lg' : 'text-base'} ${variant === 'solid' ? 'text-ink-900' : 'text-white'}`}>
          Wasl <span className={`font-arabic-display font-normal ${variant === 'solid' ? 'text-ink-500' : 'text-white/70'}`}>وصل</span>
        </span>
        {sub && <span className={`block text-xs ${variant === 'solid' ? 'text-ink-500' : 'text-white/60'}`}>{sub}</span>}
      </span>
    </span>
  );
}
