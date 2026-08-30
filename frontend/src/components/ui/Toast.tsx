import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
  type LucideIcon,
} from 'lucide-react';

import { toastItem } from '@/animations/variants';
import { cn } from '@/utils/cn';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastRecord {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
  /** Milliseconds before auto-dismiss. 0 keeps it until dismissed manually. */
  duration: number;
}

const VARIANT_STYLE: Record<
  ToastVariant,
  { icon: LucideIcon; accent: string; iconClass: string }
> = {
  success: {
    icon: CheckCircle2,
    accent: 'bg-success-500',
    iconClass: 'text-success-500',
  },
  error: { icon: XCircle, accent: 'bg-danger-500', iconClass: 'text-danger-500' },
  warning: {
    icon: AlertTriangle,
    accent: 'bg-warning-500',
    iconClass: 'text-warning-500',
  },
  info: { icon: Info, accent: 'bg-brand-500', iconClass: 'text-brand-500' },
};

interface ToastProps {
  toast: ToastRecord;
  onDismiss: (id: string) => void;
}

/**
 * A single toast. Presentational only — the provider owns timing and stacking,
 * so this can also be rendered standalone in isolation or in tests.
 */
export function Toast({ toast, onDismiss }: ToastProps) {
  const { icon: Icon, accent, iconClass } = VARIANT_STYLE[toast.variant];

  return (
    <motion.div
      layout
      variants={toastItem}
      initial="initial"
      animate="animate"
      exit="exit"
      role={toast.variant === 'error' ? 'alert' : 'status'}
      aria-live={toast.variant === 'error' ? 'assertive' : 'polite'}
      className="glass-strong pointer-events-auto relative w-full overflow-hidden rounded-2xl shadow-lift"
    >
      <span className={cn('absolute inset-y-0 left-0 w-[3px]', accent)} />

      <div className="flex items-start gap-3 p-4 pl-5">
        <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', iconClass)} aria-hidden />

        <div className="min-w-0 flex-1">
          <p className="t-label text-ink">{toast.title}</p>
          {toast.description ? (
            <p className="t-body mt-1 break-words text-[13px] leading-relaxed text-ink-muted">
              {toast.description}
            </p>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          aria-label="Dismiss notification"
          className="-m-1 rounded-lg p-1 text-ink-faint transition-colors hover:bg-white/5 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      {toast.duration > 0 ? (
        <motion.span
          className={cn('absolute bottom-0 left-0 h-[2px] opacity-40', accent)}
          initial={{ width: '100%' }}
          animate={{ width: '0%' }}
          transition={{ duration: toast.duration / 1000, ease: 'linear' }}
        />
      ) : null}
    </motion.div>
  );
}
