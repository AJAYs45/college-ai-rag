import { motion } from 'framer-motion';
import { TrendingDown, TrendingUp } from 'lucide-react';
import type { ReactNode } from 'react';

import { staggerItem } from '@/animations/variants';
import { SkeletonStat } from '@/components/ui/Skeleton';
import { useCountUp } from '@/hooks/useCountUp';
import { cn } from '@/utils/cn';

export type StatTone = 'brand' | 'accent' | 'success' | 'warning' | 'danger';

const ICON_TONE: Record<StatTone, string> = {
  brand: 'bg-brand-500/[0.1] text-brand-500',
  accent: 'bg-accent-500/[0.1] text-accent-500',
  success: 'bg-success-500/[0.1] text-success-500',
  warning: 'bg-warning-500/[0.12] text-warning-500',
  danger: 'bg-danger-500/[0.1] text-danger-500',
};

interface StatCardProps {
  label: string;
  /** Numbers count up; strings render as-is. */
  value: number | string;
  icon?: ReactNode;
  tone?: StatTone;
  /** Percentage change. Positive renders green, negative red. */
  trend?: number | null;
  trendLabel?: string;
  footnote?: string;
  suffix?: string;
  isLoading?: boolean;
  onClick?: () => void;
  className?: string;
}

export function StatCard({
  label,
  value,
  icon,
  tone = 'brand',
  trend = null,
  trendLabel,
  footnote,
  suffix,
  isLoading = false,
  onClick,
  className,
}: StatCardProps) {
  const isNumeric = typeof value === 'number';
  const animated = useCountUp(isNumeric ? value : 0);

  if (isLoading) return <SkeletonStat className={className} />;

  const displayValue = isNumeric
    ? Math.round(animated).toLocaleString()
    : value;

  return (
    <motion.div
      variants={staggerItem}
      whileHover={onClick ? { y: -4 } : undefined}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={cn(
        'sheen group relative overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-soft transition-shadow duration-200 ease-premium',
        onClick && 'cursor-pointer hover:shadow-lift',
        className,
      )}
    >
      {/* Soft corner glow that intensifies on hover */}
      <span
        aria-hidden
        className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-brand opacity-[0.07] blur-2xl transition-opacity duration-300 group-hover:opacity-[0.16]"
      />

      <div className="flex items-start justify-between gap-3">
        <p className="t-label">{label}</p>
        {icon ? (
          <span
            className={cn(
              'grid h-9 w-9 shrink-0 place-items-center rounded-xl [&>svg]:h-[18px] [&>svg]:w-[18px]',
              ICON_TONE[tone],
            )}
          >
            {icon}
          </span>
        ) : null}
      </div>

      <p
        className="mt-3 font-display text-[1.75rem] font-bold leading-none tracking-tight text-ink"
        // Screen readers get the settled figure, not the mid-animation one.
        aria-label={`${label}: ${isNumeric ? value : value}${suffix ?? ''}`}
      >
        {displayValue}
        {suffix ? (
          <span className="ml-1 text-base font-semibold text-ink-faint">{suffix}</span>
        ) : null}
      </p>

      {trend !== null || footnote ? (
        <div className="mt-2.5 flex items-center gap-2">
          {trend !== null ? (
            <span
              className={cn(
                'inline-flex items-center gap-1 text-[12.5px] font-semibold',
                trend >= 0 ? 'text-success-500' : 'text-danger-500',
              )}
            >
              {trend >= 0 ? (
                <TrendingUp className="h-3.5 w-3.5" aria-hidden />
              ) : (
                <TrendingDown className="h-3.5 w-3.5" aria-hidden />
              )}
              {Math.abs(trend).toFixed(1)}%
            </span>
          ) : null}
          {trendLabel || footnote ? (
            <span className="truncate text-[12.5px] text-ink-faint">
              {trendLabel ?? footnote}
            </span>
          ) : null}
        </div>
      ) : null}
    </motion.div>
  );
}
