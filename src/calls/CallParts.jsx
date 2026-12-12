import { useEffect, useRef, useState } from 'react';
import { initials } from './format';

// Shared pieces of the call and meeting screens.

export function Media({ stream, muted = false, mirror = false, className = '', audioOnly = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream ?? null;
  }, [stream]);
  if (audioOnly) return <audio ref={ref} autoPlay />;
  return <video ref={ref} autoPlay playsInline muted={muted} className={`${className} ${mirror ? '-scale-x-100' : ''}`} />;
}

export function Elapsed({ since }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const s = Math.max(0, Math.floor((now - since) / 1000));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, '0');
  return (
    <span className="font-mono tabular-nums">
      {h ? `${h}:` : ''}
      {mm}:{String(s % 60).padStart(2, '0')}
    </span>
  );
}

export function RoundButton({ onClick, label, active = false, danger = false, accept = false, small = false, showLabel = true, children }) {
  const tone = danger
    ? 'bg-brand-600 hover:bg-brand-700 text-white border-brand-800'
    : accept
      ? 'bg-sage-600 hover:bg-sage-700 text-white border-sage-800'
      : active
        ? 'bg-cream-50 text-ink-900 border-cream-50'
        : 'bg-white/10 hover:bg-white/20 text-white border-white/20';
  const size = small ? 'h-10 w-10' : 'h-14 w-14';
  return (
    <button type="button" onClick={onClick} title={label} aria-label={label} className="flex flex-col items-center gap-1.5 cursor-pointer group">
      <span className={`${size} rounded-full border flex items-center justify-center transition-colors ${tone}`}>{children}</span>
      {showLabel && <span className="text-[10px] text-cream-200/80 group-hover:text-white whitespace-nowrap">{label}</span>}
    </button>
  );
}

export function Face({ name, className = 'h-28 w-28 text-4xl' }) {
  return <div className={`rounded-full bg-sand-300 text-brand-900 font-display font-semibold flex items-center justify-center shrink-0 ${className}`}>{initials(name)}</div>;
}
