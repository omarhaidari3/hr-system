import { useState } from 'react';

// Wasl's logo: the Arabic letter و (waw), the first letter of وصل and the word
// for "and", the letter that connects. The same drawing is public/favicon.svg.
//
// variant "solid": deep red square, cream letter (on light backgrounds)
// variant "light": soft white square, white letter (on the red side panels)
// interactive: the letter writes itself in when it first appears, the mark leans
// a little under the mouse, and a press turns it over once while the letter is
// written again (styles in index.css, "Wasl mark").
export function WaslMark({ className = 'h-9 w-9', variant = 'solid', interactive = false }) {
  const solid = variant === 'solid';
  const [turns, setTurns] = useState(0);
  return (
    <svg
      key={turns}
      viewBox="0 0 48 48"
      className={`${className} ${interactive ? `wasl-mark ${turns ? 'wasl-turn' : 'wasl-intro'}` : ''}`}
      aria-hidden="true"
      onPointerDown={interactive ? () => setTurns((n) => n + 1) : undefined}
    >
      <rect width="48" height="48" rx="12" fill={solid ? 'var(--color-brand-700)' : 'rgb(255 255 255 / 0.12)'} />
      <path
        d="M27.5 24.6a6.6 6.6 0 1 1 6.6-6.6c0 11.2-6.4 19.4-18.6 20.2"
        pathLength="1"
        fill="none"
        stroke={solid ? '#F7F2EB' : '#ffffff'}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// The logo with the name beside it. Always English: the Arabic name is
// written in sentences, never added to the logo.
export function WaslLogo({ variant = 'solid', size = 'md', sub, interactive = true }) {
  const mark = size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';
  return (
    <span className="flex items-center gap-2.5">
      <WaslMark className={`${mark} shrink-0`} variant={variant} interactive={interactive} />
      <span className="leading-tight">
        <span className={`block font-semibold tracking-tight ${size === 'lg' ? 'text-lg' : 'text-base'} ${variant === 'solid' ? 'text-ink-900' : 'text-white'}`}>
          Wasl
        </span>
        {sub && <span className={`block text-xs ${variant === 'solid' ? 'text-ink-500' : 'text-white/60'}`}>{sub}</span>}
      </span>
    </span>
  );
}
