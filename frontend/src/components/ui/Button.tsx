import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

import { Spinner } from '@/components/ui/Spinner';
import { cn } from '@/utils/cn';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'glass';

export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm';

const BASE =
  'relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-all duration-200 ease-premium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]';

const VARIANT: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-brand text-white shadow-soft hover:shadow-glow hover:brightness-110',
  secondary:
    'bg-elevated text-ink border border-line hover:border-brand-400/50 hover:bg-brand-500/[0.06]',
  outline:
    'border border-brand-500/40 bg-transparent text-brand-600 hover:bg-brand-500/10 dark:text-brand-300',
  ghost: 'text-ink-muted hover:bg-ink/[0.05] hover:text-ink dark:hover:bg-white/[0.06]',
  danger: 'bg-danger-500 text-white shadow-soft hover:bg-danger-600',
  glass: 'glass text-ink hover:bg-white/10',
};

const SIZE: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-[13px]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-7 text-[0.9375rem]',
  icon: 'h-11 w-11',
  'icon-sm': 'h-9 w-9',
};

/** Exported so links (react-router <Link>) can borrow button styling. */
export function buttonStyles(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className?: string,
): string {
  return cn(BASE, VARIANT[variant], SIZE[size], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Swaps the leading icon for a spinner and blocks interaction. */
  isLoading?: boolean;
  loadingText?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    isLoading = false,
    loadingText,
    leftIcon,
    rightIcon,
    fullWidth = false,
    className,
    children,
    disabled,
    type = 'button',
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      // Disable while pending so a double-click can't fire two mutations.
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={buttonStyles(variant, size, cn(fullWidth && 'w-full', className))}
      {...rest}
    >
      {isLoading ? <Spinner size="sm" /> : leftIcon}
      {isLoading && loadingText ? loadingText : children}
      {!isLoading && rightIcon}
    </button>
  );
});
