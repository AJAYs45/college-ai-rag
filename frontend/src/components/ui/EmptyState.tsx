import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

import { slideUp } from '@/animations/variants';
import { cn } from '@/utils/cn';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  /** `inline` fits inside a card; `page` centres in the viewport region. */
  size?: 'inline' | 'page';
  className?: string;
}

/**
 * Shown when a request succeeded but returned nothing. Deliberately distinct
 * from <ErrorState> — "there's nothing here yet" is not a failure, and the copy
 * should tell the user how to change that.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  size = 'inline',
  className,
}: EmptyStateProps) {
  return (
    <motion.div
      variants={slideUp}
      initial="initial"
      animate="animate"
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 text-center',
        size === 'page' ? 'min-h-[380px] py-16' : 'py-12',
        className,
      )}
    >
      {icon ? (
        <span className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-brand-500/[0.08] text-brand-500 [&>svg]:h-7 [&>svg]:w-7">
          {icon}
        </span>
      ) : null}

      <h3 className="t-heading text-ink">{title}</h3>
      {description ? (
        <p className="mt-2 max-w-sm text-[13.5px] leading-relaxed text-ink-muted">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </motion.div>
  );
}
