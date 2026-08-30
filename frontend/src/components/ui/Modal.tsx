import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { backdrop, modalPanel } from '@/animations/variants';
import { cn } from '@/utils/cn';

const WIDTH = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
} as const;

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  size?: keyof typeof WIDTH;
  /** Sticky action row at the bottom of the panel. */
  footer?: ReactNode;
  /** Set false for destructive confirmations that need a deliberate choice. */
  closeOnBackdrop?: boolean;
  children: ReactNode;
  className?: string;
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  size = 'md',
  footer,
  closeOnBackdrop = true,
  children,
  className,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  /* Escape closes, and body scroll is locked while open. */
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    // Preserve whatever the page already had rather than assuming ''.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  /* Move focus into the panel so keyboard users aren't left behind it. */
  useEffect(() => {
    if (!isOpen) return;
    const frame = requestAnimationFrame(() => {
      const focusable = panelRef.current?.querySelector<HTMLElement>(
        'input:not([type="hidden"]), textarea, select, button:not([data-modal-close]), [href], [tabindex]:not([tabindex="-1"])',
      );
      (focusable ?? panelRef.current)?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen ? (
        <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-6">
          <motion.div
            variants={backdrop}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={closeOnBackdrop ? onClose : undefined}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          <motion.div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === 'string' ? title : undefined}
            variants={modalPanel}
            initial="initial"
            animate="animate"
            exit="exit"
            className={cn(
              'glass-strong relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl',
              WIDTH[size],
              className,
            )}
          >
            {title || description ? (
              <div className="flex items-start justify-between gap-4 border-b border-line/70 px-6 py-5">
                <div className="min-w-0">
                  {title ? <h2 className="t-heading text-ink">{title}</h2> : null}
                  {description ? (
                    <p className="mt-1 text-[13px] text-ink-muted">{description}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  data-modal-close
                  onClick={onClose}
                  aria-label="Close dialog"
                  className="-m-1.5 shrink-0 rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-ink/[0.06] hover:text-ink dark:hover:bg-white/[0.07]"
                >
                  <X className="h-[18px] w-[18px]" aria-hidden />
                </button>
              </div>
            ) : null}

            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>

            {footer ? (
              <div className="flex flex-col-reverse gap-3 border-t border-line/70 px-6 py-4 sm:flex-row sm:justify-end">
                {footer}
              </div>
            ) : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
