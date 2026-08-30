import { AlertCircle, ChevronDown } from 'lucide-react';
import { forwardRef, useId, type SelectHTMLAttributes } from 'react';

import { fieldShellStyles, fieldStateStyles } from '@/components/ui/Input';
import { cn } from '@/utils/cn';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label?: string;
  error?: string;
  hint?: string;
  options: SelectOption[];
  /** Rendered as a disabled first option, so "no choice" is representable. */
  placeholder?: string;
}

/**
 * Native <select> on purpose: it gets platform-correct pickers on iOS and
 * Android for free, and keyboard/screen-reader behaviour that a custom
 * listbox would have to re-earn.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, hint, options, placeholder, className, id, ...rest },
  ref,
) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const describedBy = error
    ? `${selectId}-error`
    : hint
      ? `${selectId}-hint`
      : undefined;

  return (
    <div className="w-full">
      {label ? (
        <label
          htmlFor={selectId}
          className="mb-2 block text-[13px] font-medium text-ink-muted"
        >
          {label}
        </label>
      ) : null}

      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            fieldShellStyles,
            fieldStateStyles(Boolean(error)),
            'h-11 cursor-pointer appearance-none bg-surface pl-4 pr-11 text-sm',
            className,
          )}
          {...rest}
        >
          {placeholder ? (
            <option value="" disabled>
              {placeholder}
            </option>
          ) : null}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>

        <ChevronDown
          className="pointer-events-none absolute right-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-faint"
          aria-hidden
        />
      </div>

      {error ? (
        <p
          id={`${selectId}-error`}
          className="mt-1.5 flex items-start gap-1.5 text-[12.5px] font-medium text-danger-500"
        >
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p id={`${selectId}-hint`} className="mt-1.5 text-[12.5px] text-ink-faint">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
