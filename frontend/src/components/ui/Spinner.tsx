import { cn } from '@/utils/cn';

const SIZE = {
  xs: 'h-3 w-3 border',
  sm: 'h-4 w-4 border-[1.5px]',
  md: 'h-5 w-5 border-2',
  lg: 'h-8 w-8 border-2',
} as const;

interface SpinnerProps {
  size?: keyof typeof SIZE;
  className?: string;
  label?: string;
}

/**
 * Indeterminate spinner. Used inside buttons and for inline pending states —
 * full-page and list loading should use <Skeleton> instead so the layout
 * doesn't jump when data arrives.
 */
export function Spinner({ size = 'sm', className, label }: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label={label ?? 'Loading'}
      className={cn(
        'inline-block shrink-0 animate-spin rounded-full border-current border-r-transparent align-[-0.125em]',
        SIZE[size],
        className,
      )}
    />
  );
}
