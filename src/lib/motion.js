import { useEffect, useRef } from 'react';

// Calm, small movements in the spirit of Linear: things ease in as you scroll,
// cards light up under the mouse, the hero picture leans toward the pointer.
// Everything stays still for people who ask their device for less motion.

const calm = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

// Elements with data-reveal fade up when they come into view.
// Only hidden once this runs, so nothing is lost if scripts fail.
export function useReveal() {
  useEffect(() => {
    if (calm() || !('IntersectionObserver' in window)) return;
    const root = document.documentElement;
    root.classList.add('motion-ok');
    const seen = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          seen.unobserve(entry.target);
        }),
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
    );
    document.querySelectorAll('[data-reveal]').forEach((el) => seen.observe(el));
    return () => {
      seen.disconnect();
      root.classList.remove('motion-ok');
    };
  }, []);
}

// Cards with the "spotlight" class get a soft glow and border light that follows the mouse.
// One listener for the whole page.
export function useSpotlight() {
  useEffect(() => {
    if (calm() || !finePointer()) return;
    const onMove = (e) => {
      const card = e.target.closest?.('.spotlight');
      if (!card) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - box.left}px`);
      card.style.setProperty('--my', `${e.clientY - box.top}px`);
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => document.removeEventListener('pointermove', onMove);
  }, []);
}

// The element leans a few degrees toward the pointer, and settles back when it leaves.
// Put the ref on the area that listens; the element with data-tilt inside it moves.
export function useTilt(max = 5) {
  const ref = useRef(null);
  useEffect(() => {
    const area = ref.current;
    const target = area?.querySelector('[data-tilt]');
    if (!area || !target || calm() || !finePointer()) return;
    let frame = 0;
    const onMove = (e) => {
      const box = area.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width - 0.5;
      const y = (e.clientY - box.top) / box.height - 0.5;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        target.style.transform = `perspective(1400px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg)`;
        area.style.setProperty('--gx', `${e.clientX - box.left}px`);
        area.style.setProperty('--gy', `${e.clientY - box.top}px`);
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(frame);
      target.style.transform = '';
    };
    area.addEventListener('pointermove', onMove);
    area.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      area.removeEventListener('pointermove', onMove);
      area.removeEventListener('pointerleave', onLeave);
    };
  }, [max]);
  return ref;
}

// 0 to 1 as the element passes through the screen, kept in the --p style value.
// Used for the line that connects the steps (Wasl means "connection").
export function useScrollProgress() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (calm()) {
      el.style.setProperty('--p', '1');
      return;
    }
    let frame = 0;
    const update = () => {
      const box = el.getBoundingClientRect();
      const view = window.innerHeight;
      const p = Math.min(1, Math.max(0, (view * 0.85 - box.top) / (box.height + view * 0.25)));
      el.style.setProperty('--p', p.toFixed(3));
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return ref;
}

// True once the page has been scrolled a little (the top bar gets its edge then).
export function onScrolled(callback) {
  const check = () => callback(window.scrollY > 8);
  check();
  window.addEventListener('scroll', check, { passive: true });
  return () => window.removeEventListener('scroll', check);
}
