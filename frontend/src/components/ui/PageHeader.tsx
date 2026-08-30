import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

interface PageHeaderProps {
  /** Small uppercase line above the title, e.g. the module name. */
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  /** Buttons, filters, search — stacks below the title on mobile. */
  actions?: ReactNode;
  /** Badges or meta chips rendered under the description. */
  meta?: ReactNode;
  className?: string;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  icon,
  actions,
  meta,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between',
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-4">
        {icon ? (
          <span className="hidden h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-brand text-white shadow-soft sm:grid [&>svg]:h-6 [&>svg]:w-6">
            {icon}
          </span>
        ) : null}

        <div className="min-w-0">
          {eyebrow ? <p className="t-label mb-1.5">{eyebrow}</p> : null}
          <h1 className="t-title text-ink">{title}</h1>
          {description ? (
            <p className="t-body mt-1.5 max-w-2xl">{description}</p>
          ) : null}
          {meta ? <div className="mt-3 flex flex-wrap gap-2">{meta}</div> : null}
        </div>
      </div>

      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>
      ) : null}
    </header>
  );
}
