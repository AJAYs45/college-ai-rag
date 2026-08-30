import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

export interface TabItem<T extends string = string> {
  value: T;
  label: string;
  icon?: ReactNode;
  /** Count chip on the right of the label. */
  count?: number;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Unique per instance — required so two tab strips don't share the pill. */
  layoutId?: string;
  className?: string;
}

/**
 * Segmented tab strip. The active pill slides between tabs via a shared
 * `layoutId`, which is the one place a layout animation genuinely helps
 * comprehension. Scrolls horizontally rather than wrapping on narrow screens.
 */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  layoutId = 'tab-pill',
  className,
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        'no-scrollbar flex gap-1 overflow-x-auto rounded-xl border border-line bg-elevated/60 p-1',
        className,
      )}
    >
      {items.map((item) => {
        const isActive = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.value)}
            className={cn(
              'relative flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-[13px] font-semibold transition-colors duration-200',
              isActive ? 'text-white' : 'text-ink-muted hover:text-ink',
            )}
          >
            {isActive ? (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-lg bg-gradient-brand shadow-soft"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              />
            ) : null}

            <span className="relative z-10 flex items-center gap-2">
              {item.icon ? (
                <span className="[&>svg]:h-4 [&>svg]:w-4" aria-hidden>
                  {item.icon}
                </span>
              ) : null}
              {item.label}
              {typeof item.count === 'number' ? (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums',
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-ink/[0.07] text-ink-muted dark:bg-white/[0.08]',
                  )}
                >
                  {item.count}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
