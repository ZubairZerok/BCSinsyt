import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';

let openCount = 0;
function lockScroll() {
  openCount += 1;
  if (openCount === 1) document.body.style.overflow = 'hidden';
}
function unlockScroll() {
  openCount = Math.max(0, openCount - 1);
  if (openCount === 0) document.body.style.overflow = '';
}

const FOCUSABLE = 'a[href],button:not([disabled]),textarea,input,select,[tabindex]:not([tabindex="-1"])';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** "auto": bottom sheet on mobile, centered dialog on ≥sm. "side": right drawer on ≥sm. */
  variant?: 'auto' | 'side';
  hideClose?: boolean;
  className?: string;
}

const widths = { sm: 'sm:max-w-sm', md: 'sm:max-w-md', lg: 'sm:max-w-lg', xl: 'sm:max-w-2xl' };

export function Sheet({ open, onClose, title, description, children, footer, size = 'md', variant = 'auto', hideClose, className }: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    lockScroll();
    const prevFocus = document.activeElement as HTMLElement | null;
    const t = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const auto = panel.querySelector<HTMLElement>('[data-autofocus]');
      (auto || panel).focus({ preventScroll: true });
    }, 30);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
      } else if (e.key === 'Tab' && panelRef.current) {
        const nodes = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((n) => n.offsetParent !== null);
        if (nodes.length === 0) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey, true);
      unlockScroll();
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;

  const side = variant === 'side';

  return createPortal(
    <div className={cn('fixed inset-0 z-[70] flex', side ? 'items-end sm:items-stretch sm:justify-end' : 'items-end justify-center sm:items-center sm:p-6')}>
      <div className="absolute inset-0 animate-fade-in bg-ink-900/30 backdrop-blur-[3px]" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={cn(
          'glass-strong relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] outline-none',
          side
            ? 'animate-sheet-up sm:h-full sm:max-h-none sm:w-[440px] sm:max-w-[92vw] sm:animate-slide-left sm:rounded-none sm:rounded-l-[28px]'
            : cn('animate-sheet-up sm:animate-pop-in sm:rounded-[28px]', widths[size]),
          className
        )}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-ink-900/15 sm:hidden" aria-hidden />
        {(title || !hideClose) && (
          <div className="flex shrink-0 items-start justify-between gap-3 px-5 pb-2 pt-3 sm:px-6 sm:pt-5">
            <div className="min-w-0">
              {title && (
                <h2 id={titleId} className="text-lg font-bold">
                  {title}
                </h2>
              )}
              {description && <p className="mt-0.5 text-[13px] text-ink-500">{description}</p>}
            </div>
            {!hideClose && (
              <button
                onClick={onClose}
                aria-label="বন্ধ করুন"
                className="-mr-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-500 transition hover:bg-ink-900/5 hover:text-ink-900"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 sm:px-6">{children}</div>
        {footer && <div className="pb-safe shrink-0 border-t hairline bg-white/60 px-5 pt-3 sm:px-6 sm:pb-4">{footer}</div>}
        {!footer && <div className="pb-safe shrink-0" />}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmSheet({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'নিশ্চিত করুন',
  cancelLabel = 'বাতিল',
  danger,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <div className="flex gap-2">
          <button onClick={onClose} className="h-11 flex-1 rounded-xl bg-ink-900/5 text-sm font-semibold text-ink-700 transition hover:bg-ink-900/10">
            {cancelLabel}
          </button>
          <button
            data-autofocus
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={cn(
              'h-11 flex-1 rounded-xl text-sm font-semibold transition',
              danger ? 'bg-rose-600 text-white hover:bg-rose-700' : 'bg-brand-400 text-ink-900 hover:bg-brand-300'
            )}
          >
            {confirmLabel}
          </button>
        </div>
      }
    >
      {children}
    </Sheet>
  );
}
