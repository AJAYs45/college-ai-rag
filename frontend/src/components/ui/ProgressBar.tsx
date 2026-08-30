import { motion } from 'framer-motion';

import { EASE } from '@/animations/variants';
import { cn } from '@/utils/cn';

export type ProgressTone = 'brand' | 'success' | 'warning' | 'danger' | 'accent';

const TONE: Record<ProgressTone, string> = {
  brand: 'bg-gradient-brand',
  accent: 'bg-accent-500',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  danger: 'bg-danger-500',
};

const HEIGHT = { xs: 'h-1', sm: 'h-1.5', md: 'h-2.5', lg: 'h-3.5' } as const;

interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: ProgressTone;
  size?: keyof typeof HEIGHT;
  label?: string;
  /** Shows "value / max" or a percentage above the track. */
  showValue?: boolean;
  valueFormatter?: (value: number, max: number) => string;
  className?: string;
}

export function ProgressBar({
  value,
  max = 100,
  tone = 'brand',
  size = 'md',
  label,
  showValue = false,
  valueFormatter,
  className,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  // Clamp so a surprising API value can't overflow the track.
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percent = (clamped / safeMax) * 100;

  return (
    <div className={cn('w-full', className)}>
      {label || showValue ? (
        <div className="mb-2 flex items-baseline justify-between gap-3">
          {label ? (
            <span className="text-[13px] font-medium text-ink-muted">{label}</span>
          ) : null}
          {showValue ? (
            <span className="shrink-0 tabular-nums text-[13px] font-semibold text-ink">
              {valueFormatter
                ? valueFormatter(clamped, safeMax)
                : `${Math.round(percent)}%`}
            </span>
          ) : null}
        </div>
      ) : null}

      <div
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-label={label}
        className={cn(
          'w-full overflow-hidden rounded-full bg-ink/[0.08] dark:bg-white/[0.08]',
          HEIGHT[size],
        )}
      >
        <motion.div
          className={cn('h-full rounded-full', TONE[tone])}
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.7, ease: EASE }}
        />
      </div>
    </div>
  );
}
