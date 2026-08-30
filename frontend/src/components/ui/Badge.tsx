import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

export type BadgeTone =
  | 'neutral'
  | 'brand'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger';

const TONE: Record<BadgeTone, string> = {
  neutral: 'bg-ink/[0.06] text-ink-muted dark:bg-white/[0.07]',
  brand: 'bg-brand-500/[0.12] text-brand-600 dark:text-brand-300',
  accent: 'bg-accent-500/[0.12] text-accent-600 dark:text-accent-400',
  success: 'bg-success-500/[0.12] text-success-600 dark:text-success-400',
  warning: 'bg-warning-500/[0.14] text-warning-600 dark:text-warning-400',
  danger: 'bg-danger-500/[0.12] text-danger-600 dark:text-danger-400',
};

const DOT: Record<BadgeTone, string> = {
  neutral: 'bg-ink-faint',
  brand: 'bg-brand-500',
  accent: 'bg-accent-500',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  danger: 'bg-danger-500',
};

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  size?: 'sm' | 'md';
  /** Leading status dot; `pulse` adds a slow ring for live states. */
  dot?: boolean;
  pulse?: boolean;
  icon?: ReactNode;
  className?: string;
}

export function Badge({
  children,
  tone = 'neutral',
  size = 'sm',
  dot = false,
  pulse = false,
  icon,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold',
        size === 'sm' ? 'px-2.5 py-1 text-[11.5px]' : 'px-3 py-1.5 text-[13px]',
        TONE[tone],
        className,
      )}
    >
      {dot ? (
        <span className="relative flex h-1.5 w-1.5 shrink-0">
          {pulse ? (
            <span
              className={cn(
                'absolute inset-0 animate-pulse-ring rounded-full',
                DOT[tone],
              )}
            />
          ) : null}
          <span className={cn('h-1.5 w-1.5 rounded-full', DOT[tone])} />
        </span>
      ) : null}
      {icon ? (
        <span className="[&>svg]:h-3.5 [&>svg]:w-3.5" aria-hidden>
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  );
}
