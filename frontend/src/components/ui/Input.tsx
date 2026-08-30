import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';

import { cn } from '@/utils/cn';

export const fieldShellStyles =
  'w-full rounded-xl border bg-surface/60 text-ink placeholder:text-ink-faint transition-all duration-200 ease-premium focus:outline-none disabled:cursor-not-allowed disabled:opacity-60';

export const fieldStateStyles = (hasError: boolean) =>
  hasError
    ? 'border-danger-500/60 focus:border-danger-500 focus:ring-4 focus:ring-danger-500/15'
    : 'border-line hover:border-ink-faint/60 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  /** Validation message. Its presence switches the field to the error style. */
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
  /** Renders a show/hide toggle. Overrides `type`. */
  isPassword?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    error,
    hint,
    leftIcon,
    rightSlot,
    isPassword = false,
    className,
    id,
    type = 'text',
    ...rest
  },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

  const [isRevealed, setIsRevealed] = useState(false);
  const resolvedType = isPassword ? (isRevealed ? 'text' : 'password') : type;

  return (
    <div className="w-full">
      {label ? (
        <label
          htmlFor={inputId}
          className="mb-2 block text-[13px] font-medium text-ink-muted"
        >
          {label}
        </label>
      ) : null}

      <div className="relative">
        {leftIcon ? (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint [&>svg]:h-[18px] [&>svg]:w-[18px]">
            {leftIcon}
          </span>
        ) : null}

        <input
          ref={ref}
          id={inputId}
          type={resolvedType}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            fieldShellStyles,
            fieldStateStyles(Boolean(error)),
            'h-11 px-4 text-sm',
            leftIcon && 'pl-11',
            (isPassword || rightSlot) && 'pr-11',
            className,
          )}
          {...rest}
        />

        {isPassword ? (
          <button
            type="button"
            onClick={() => setIsRevealed((value) => !value)}
            // tabIndex -1 keeps Tab going straight from password to submit
            tabIndex={-1}
            aria-label={isRevealed ? 'Hide password' : 'Show password'}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-ink-faint transition-colors hover:bg-ink/[0.05] hover:text-ink dark:hover:bg-white/[0.06]"
          >
            {isRevealed ? (
              <EyeOff className="h-[18px] w-[18px]" aria-hidden />
            ) : (
              <Eye className="h-[18px] w-[18px]" aria-hidden />
            )}
          </button>
        ) : (
          rightSlot && (
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint">
              {rightSlot}
            </span>
          )
        )}
      </div>

      {error ? (
        <p
          id={`${inputId}-error`}
          className="mt-1.5 flex items-start gap-1.5 text-[12.5px] font-medium text-danger-500"
        >
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="mt-1.5 text-[12.5px] text-ink-faint">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
