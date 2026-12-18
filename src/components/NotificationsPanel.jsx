import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, CalendarHeart, FileWarning, Info, X } from 'lucide-react';
import { t } from '../i18n';

const TONES = {
  warning: { icon: FileWarning, mark: 'bg-sand-300', text: 'text-sand-800' },
  birthday: { icon: CalendarHeart, mark: 'bg-sage-500', text: 'text-sage-800' },
  info: { icon: Info, mark: 'bg-brand-600', text: 'text-brand-700' }
};

// Where the panel goes: under the bell, kept inside the screen. On phones it spans the width.
function usePanelPosition(open, anchorRef) {
  const [style, setStyle] = useState(null);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const rect = anchorRef.current?.getBoundingClientRect();
      if (!rect) return;
      const gap = 8;
      const vw = window.innerWidth;
      const top = rect.bottom + gap;
      const maxHeight = window.innerHeight - top - 12;
      if (vw < 520) {
        setStyle({ top, left: gap, right: gap, maxHeight });
        return;
      }
      const width = 360;
      const left = Math.min(Math.max(gap, rect.right - width), vw - width - gap);
      setStyle({ top, left, width, maxHeight });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open, anchorRef]);

  return style;
}

/**
 * A bell button with a dropdown list.
 * items: [{ id, title, message, tone, time, unread, onClick }]
 * variant: 'light' (on cream backgrounds), 'dark' (on the red header) or 'plain' (the phone top bar)
 */
export default function NotificationsPanel({ items, title = t("Notifications"), emptyText = t("Nothing new."), variant = 'light', onOpen, footer }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef(null);
  const panelRef = useRef(null);
  const style = usePanelPosition(open, buttonRef);
  const unread = items.filter((i) => i.unread).length;

  // Remember which ones were new when the panel opened, so they stay marked while it is open.
  const [freshIds, setFreshIds] = useState(() => new Set());

  const toggle = () => {
    if (!open) {
      setFreshIds(new Set(items.filter((i) => i.unread).map((i) => i.id)));
      onOpen?.();
    }
    setOpen(!open);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (panelRef.current?.contains(e.target) || buttonRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const plain = variant === 'plain';
  const buttonLook = plain
    ? 'text-ink-800 !p-2 !rounded-full active:scale-90'
    : variant === 'dark'
      ? `text-cream-100 hover:bg-white/10 ${open ? 'bg-white/15' : ''}`
      : `bg-white border border-ink-300 text-ink-700 hover:bg-cream-100 ${open ? 'bg-cream-200 border-ink-400' : ''}`;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={`${title}${unread ? t(", {v0} new", { v0: unread }) : ''}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={toggle}
        className={`relative p-2.5 rounded-md transition cursor-pointer ${buttonLook}`}
      >
        <Bell className={plain ? "w-[22px] h-[22px]" : "w-4 h-4"} strokeWidth={plain ? 1.8 : 2} />
        {unread > 0 && (
          <span className={`absolute ${plain ? "top-0.5 end-0.5 min-w-4 h-4 text-[9.5px]" : "-top-1.5 -end-1.5 min-w-[18px] h-[18px] text-[10px]"} px-1 rounded-full bg-brand-600 border-2 border-cream-50 font-semibold text-white flex items-center justify-center tabular-nums`}>
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open &&
        style &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label={title}
            style={style}
            className="fixed z-[60] flex flex-col bg-cream-50 border border-ink-300 rounded-md shadow-paper text-ink-800 text-xs animate-drop"
          >
            <div className="flex items-baseline justify-between gap-3 px-4 pt-3.5 pb-2.5 border-b border-ink-200">
              <h4 className="font-display text-base text-ink-900">{title}</h4>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-ink-500">{items.length === 0 ? 'none' : t("{v0} in total", { v0: items.length })}</span>
                <button type="button" onClick={() => setOpen(false)} aria-label={t("Close")} className="p-1 -me-1 rounded text-ink-400 hover:text-ink-800 hover:bg-cream-200 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <ul className="flex-1 overflow-y-auto divide-y divide-ink-200/70">
              {items.length === 0 ? (
                <li className="px-4 py-8 text-center text-ink-500">{emptyText}</li>
              ) : (
                items.map((item) => {
                  const tone = TONES[item.tone] || TONES.info;
                  const Icon = tone.icon;
                  const fresh = freshIds.has(item.id);
                  const Row = item.onClick ? 'button' : 'div';
                  return (
                    <li key={item.id}>
                      <Row
                        type={item.onClick ? 'button' : undefined}
                        onClick={
                          item.onClick
                            ? () => {
                                setOpen(false);
                                item.onClick();
                              }
                            : undefined
                        }
                        className={`w-full text-start flex gap-3 px-4 py-3 ${fresh ? 'bg-sand-50' : ''} ${item.onClick ? 'hover:bg-cream-200/70 cursor-pointer' : ''}`}
                      >
                        <span className={`mt-0.5 w-1 self-stretch rounded-full shrink-0 ${fresh ? tone.mark : 'bg-transparent'}`} />
                        <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${tone.text}`} />
                        <span className="min-w-0 flex-1 space-y-0.5">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="font-semibold text-ink-900 text-[12px] leading-snug">{item.title}</span>
                            {item.time && <span className="text-[10px] text-ink-400 whitespace-nowrap">{item.time}</span>}
                          </span>
                          {item.message && <span className="block text-ink-600 leading-relaxed">{item.message}</span>}
                        </span>
                      </Row>
                    </li>
                  );
                })
              )}
            </ul>

            {footer && <div className="px-4 py-2.5 border-t border-ink-200 text-[11px] text-ink-500">{footer}</div>}
          </div>,
          document.body
        )}
    </>
  );
}
