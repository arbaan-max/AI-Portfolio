import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { ease } from '../../lib/motion';

type DetailPanelProps = {
  /** Shared with the tile that opened it, so the tile grows into the panel. */
  layoutId: string;
  label: string;
  bg: string;
  fg: string;
  onClose: () => void;
  children: ReactNode;
  /** "wide" gives screen galleries more room. */
  size?: 'default' | 'wide';
};

export const TILE_RADIUS = 28;

const FOCUSABLE = [
  'a[href]:not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'textarea:not([tabindex="-1"])',
  'input:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * A bento tile expanded into a dialog. Rendered into <body> so the rest of the page can be made inert
 * while it is open. Escape, the close button or the backdrop closes it, and focus returns to the tile.
 */
export function DetailPanel({ layoutId, label, bg, fg, onClose, children, size = 'default' }: DetailPanelProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const app = document.getElementById('root');
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    app?.setAttribute('inert', '');
    closeRef.current?.focus({ preventScroll: true });

    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    // If focus ever lands outside the dialog (e.g. a click on the backdrop), bring it back.
    const onFocusIn = (event: FocusEvent) => {
      if (dialogRef.current && !dialogRef.current.contains(event.target as Node)) {
        closeRef.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocusIn);
      root.style.overflow = previousOverflow;
      app?.removeAttribute('inert');
      opener?.focus({ preventScroll: true });
    };
  }, [onClose]);

  // Keep Tab and Shift+Tab inside the dialog while it is open.
  const trapFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !dialogRef.current) {
      return;
    }
    const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (el) => el.tabIndex >= 0 && (el.offsetParent !== null || el === document.activeElement),
    );
    if (focusable.length === 0) {
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === dialogRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[80] grid place-items-center p-3 sm:p-6" data-lenis-prevent>
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-ink/45 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.4 }}
        onClick={onClose}
      />
      <motion.div
        ref={dialogRef}
        layoutId={layoutId}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={trapFocus}
        className={`relative max-h-[92svh] w-full overflow-y-auto overscroll-contain outline-none ${
          size === 'wide' ? 'max-w-6xl' : 'max-w-5xl'
        }`}
        style={{ backgroundColor: bg, color: fg, borderRadius: TILE_RADIUS, ['--dialog-fg' as string]: fg } as CSSProperties}
        transition={{ duration: 0.6, ease: ease.soft }}
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full transition-transform duration-500 ease-soft hover:rotate-90"
          style={{ backgroundColor: 'rgb(127 127 127 / 0.18)' }}
        >
          <X size={18} strokeWidth={1.8} />
        </button>
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.6, ease: ease.soft, delay: 0.3 } }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
        >
          {children}
        </motion.div>
      </motion.div>
    </div>,
    document.body,
  );
}
