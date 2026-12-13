import { RefObject, useEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.getAttribute('aria-hidden') !== 'true' && (el.offsetWidth > 0 || el.offsetHeight > 0 || el === document.activeElement)
  );
}

interface UseDialogFocusTrapOptions {
  open: boolean;
  containerRef: RefObject<HTMLElement | null>;
  onClose?: () => void;
  initialFocusRef?: RefObject<HTMLElement | null>;
  restoreFocus?: boolean;
  fallbackFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * Accessibility focus manager for modal dialogs & drawers:
 * 1) Captures previously focused trigger element before opening.
 * 2) Moves focus into dialog on open.
 * 3) Traps Tab / Shift+Tab within dialog focusable controls.
 * 4) Calls onClose on Escape (if provided) and restores focus on close.
 */
export function useDialogFocusTrap({
  open,
  containerRef,
  onClose,
  initialFocusRef,
  restoreFocus = true,
  fallbackFocusRef,
}: UseDialogFocusTrapOptions): void {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    const activeEl = document.activeElement;
    previousFocusRef.current = activeEl instanceof HTMLElement ? activeEl : null;

    const frame = window.requestAnimationFrame(() => {
      const container = containerRef.current;
      if (!container) return;

      const preferred = initialFocusRef?.current;
      if (preferred && container.contains(preferred)) {
        preferred.focus({ preventScroll: true });
        return;
      }

      const focusables = getFocusableElements(container);
      if (focusables.length > 0) {
        focusables[0].focus({ preventScroll: true });
      } else {
        container.focus({ preventScroll: true });
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      const container = containerRef.current;
      if (!container) return;

      if (e.key === 'Escape' && onCloseRef.current) {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key !== 'Tab') return;

      const focusables = getFocusableElements(container);
      if (focusables.length === 0) {
        e.preventDefault();
        container.focus({ preventScroll: true });
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const current = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        if (!current || current === first || !container.contains(current)) {
          e.preventDefault();
          last.focus({ preventScroll: true });
        }
      } else if (!current || current === last || !container.contains(current)) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', handleKeyDown, true);

      if (restoreFocus) {
        const target = previousFocusRef.current;
        window.requestAnimationFrame(() => {
          // The trigger often unmounts or becomes disabled while the overlay is open
          // (roll CTA, dice pad), which would otherwise drop focus onto <body>.
          if (target?.isConnected && !target.hasAttribute('disabled')) {
            target.focus({ preventScroll: true });
            return;
          }
          fallbackFocusRef?.current?.focus({ preventScroll: true });
        });
      }
    };
  }, [open, containerRef, initialFocusRef, restoreFocus, fallbackFocusRef]);
}
