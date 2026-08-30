import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

import { EASE } from '@/animations/variants';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { SkeletonTable } from '@/components/ui/Skeleton';
import { cn } from '@/utils/cn';

export interface DataTableColumn<T> {
  /** Stable identifier, also used as the React key for the cell. */
  key: string;
  header: ReactNode;
  render: (row: T, index: number) => ReactNode;
  className?: string;
  headerClassName?: string;
  /** Hide this column below the given breakpoint to keep mobile readable. */
  hideBelow?: 'sm' | 'md' | 'lg';
  align?: 'left' | 'right' | 'center';
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[] | undefined;
  getRowKey: (row: T, index: number) => string;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  onRowClick?: (row: T) => void;
  /** Replaces the default "Nothing here yet" panel. */
  emptyState?: ReactNode;
  caption?: string;
  className?: string;
}

const HIDE_BELOW = {
  sm: 'hidden sm:table-cell',
  md: 'hidden md:table-cell',
  lg: 'hidden lg:table-cell',
} as const;

const ALIGN = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
} as const;

/**
 * Table with loading, error and empty handling built in, so callers pass the
 * query result straight through and never render a blank region.
 */
export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  isLoading = false,
  error,
  onRetry,
  onRowClick,
  emptyState,
  caption,
  className,
}: DataTableProps<T>) {
  if (isLoading) {
    return <SkeletonTable rows={5} columns={columns.length} className={className} />;
  }

  if (error) {
    return <ErrorState error={error} onRetry={onRetry} className={className} />;
  }

  if (!rows || rows.length === 0) {
    return (
      <>
        {emptyState ?? (
          <EmptyState
            title="Nothing here yet"
            description="When records are added they will appear in this table."
            className={className}
          />
        )}
      </>
    );
  }

  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-line bg-surface shadow-soft',
        className,
      )}
    >
      {/* Horizontal scroll is the honest fallback for wide tables on phones. */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          {caption ? <caption className="sr-only">{caption}</caption> : null}

          <thead>
            <tr className="border-b border-line bg-elevated/50">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    'whitespace-nowrap px-5 py-3.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-faint',
                    column.hideBelow && HIDE_BELOW[column.hideBelow],
                    ALIGN[column.align ?? 'left'],
                    column.headerClassName,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {rows.map((row, index) => (
              <motion.tr
                key={getRowKey(row, index)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{
                  // Cap the stagger so a 50-row table doesn't crawl in.
                  delay: Math.min(index * 0.025, 0.3),
                  duration: 0.24,
                  ease: EASE,
                }}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  'border-b border-line/70 transition-colors last:border-0',
                  onRowClick &&
                    'cursor-pointer hover:bg-brand-500/[0.04] dark:hover:bg-white/[0.03]',
                )}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn(
                      'px-5 py-4 align-middle text-ink-muted',
                      column.hideBelow && HIDE_BELOW[column.hideBelow],
                      ALIGN[column.align ?? 'left'],
                      column.className,
                    )}
                  >
                    {column.render(row, index)}
                  </td>
                ))}
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
