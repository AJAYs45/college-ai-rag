import { AlertCircle } from 'lucide-react';
import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';

import { fieldShellStyles, fieldStateStyles } from '@/components/ui/Input';
import { cn } from '@/utils/cn';

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  /** Shows "n / max" beneath the field. Requires `maxLength`. */
  showCount?: boolean;
  value?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    { label, error, hint, showCount, className, id, rows = 4, maxLength, ...rest },
    ref,
  ) {
    const autoId = useId();
    const textareaId = id ?? autoId;
    const describedBy = error
      ? `${textareaId}-error`
      : hint
        ? `${textareaId}-hint`
        : undefined;

    const length = typeof rest.value === 'string' ? rest.value.length : undefined;

    return (
      <div className="w-full">
        {label ? (
          <label
            htmlFor={textareaId}
            className="mb-2 block text-[13px] font-medium text-ink-muted"
          >
            {label}
          </label>
        ) : null}

        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          maxLength={maxLength}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            fieldShellStyles,
            fieldStateStyles(Boolean(error)),
            'resize-y px-4 py-3 text-sm leading-relaxed',
            className,
          )}
          {...rest}
        />

        <div className="mt-1.5 flex items-start justify-between gap-3">
          {error ? (
            <p
              id={`${textareaId}-error`}
              className="flex items-start gap-1.5 text-[12.5px] font-medium text-danger-500"
            >
              <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
              {error}
            </p>
          ) : hint ? (
            <p id={`${textareaId}-hint`} className="text-[12.5px] text-ink-faint">
              {hint}
            </p>
          ) : (
            <span />
          )}

          {showCount && maxLength ? (
            <span
              className={cn(
                'shrink-0 tabular-nums text-[12px] text-ink-faint',
                length !== undefined && length > maxLength * 0.9 && 'text-warning-500',
              )}
            >
              {length ?? 0} / {maxLength}
            </span>
          ) : null}
        </div>
      </div>
    );
  },
);
