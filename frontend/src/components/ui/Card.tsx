import { motion } from 'framer-motion';
import type { HTMLAttributes, ReactNode } from 'react';

import { hoverLift, staggerItem } from '@/animations/variants';
import { cn } from '@/utils/cn';

export type CardVariant = 'solid' | 'glass' | 'outline' | 'ai';

const VARIANT: Record<CardVariant, string> = {
  solid: 'bg-surface border border-line shadow-soft',
  glass: 'glass',
  outline: 'border border-line bg-transparent',
  // Gradient hairline border, reserved for AI-powered surfaces
  ai: 'ring-gradient bg-surface/80 shadow-soft',
};

const PADDING = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
} as const;

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: keyof typeof PADDING;
  /** Adds hover lift + pointer cursor. Use for cards that navigate. */
  interactive?: boolean;
  /** Participates in a parent <motion.div variants={staggerContainer}> grid. */
  animate?: boolean;
  children: ReactNode;
}

export function Card({
  variant = 'solid',
  padding = 'md',
  interactive = false,
  animate = false,
  className,
  children,
  ...rest
}: CardProps) {
  const classes = cn(
    'relative rounded-2xl',
    VARIANT[variant],
    PADDING[padding],
    interactive &&
      'cursor-pointer transition-shadow duration-200 ease-premium hover:shadow-lift',
    className,
  );

  // Only opt into motion when asked — a plain div keeps large grids cheap.
  if (animate || interactive) {
    return (
      <motion.div
        variants={animate ? staggerItem : undefined}
        whileHover={interactive ? hoverLift : undefined}
        className={classes}
        {...rest}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div className={classes} {...rest}>
      {children}
    </div>
  );
}

/* ---------------------------- composition parts --------------------------- */

export function CardHeader({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-5 flex items-start justify-between gap-4', className)}>
      <div className="flex min-w-0 items-start gap-3">
        {icon ? (
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-500/[0.1] text-brand-500 [&>svg]:h-5 [&>svg]:w-5">
            {icon}
          </span>
        ) : null}
        <div className="min-w-0">
          <h3 className="t-heading truncate text-ink">{title}</h3>
          {description ? (
            <p className="mt-0.5 text-[13px] text-ink-muted">{description}</p>
          ) : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function CardFooter({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'mt-5 flex items-center gap-3 border-t border-line pt-4',
        className,
      )}
    >
      {children}
    </div>
  );
}
