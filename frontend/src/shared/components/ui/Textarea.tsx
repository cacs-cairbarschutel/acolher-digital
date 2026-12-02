import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  helperText?: string;
  error?: string;
  containerClassName?: string;
}

/**
 * Campo multilinha acessível alinhado à Seção 8.3 e 8.8 do DESIGN_v3.md (v3.1).
 * Garante label sempre visível, borda >= 3:1 (border-border-strong) e associação ARIA.
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      helperText,
      error,
      required,
      disabled,
      readOnly,
      id,
      rows = 3,
      className,
      containerClassName,
      ...rest
    },
    ref,
  ) => {
    const generatedId = useId();
    const textareaId = id ?? generatedId;
    const helperId = helperText ? `${textareaId}-helper` : undefined;
    const errorId = error ? `${textareaId}-error` : undefined;
    const describedBy = [errorId, helperId].filter(Boolean).join(' ') || undefined;

    return (
      <div className={cn('flex flex-col gap-1.5', containerClassName)}>
        <label
          htmlFor={textareaId}
          className="text-sm font-medium leading-[1.4] text-text-secondary"
        >
          <span>{label}</span>
          {required && (
            <span className="ml-1 text-xs font-normal text-text-muted">(obrigatório)</span>
          )}
        </label>

        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'w-full resize-y rounded-[var(--radius-control)] border p-3 text-sm leading-relaxed text-text-primary',
            'placeholder:text-text-muted transition-colors duration-[150ms]',
            'focus:border-brand-blue-interactive',
            error
              ? 'border-border-error bg-danger-bg/40'
              : readOnly
                ? 'border-border-default bg-surface-tertiary text-text-secondary cursor-default'
                : 'border-border-strong bg-surface-control hover:border-brand-blue-interactive',
            disabled &&
              'border-border-default bg-surface-disabled text-text-disabled cursor-not-allowed',
            className,
          )}
          {...rest}
        />

        {error && (
          <p id={errorId} role="alert" className="text-xs font-medium text-danger-fg">
            {error}
          </p>
        )}

        {helperText && !error && (
          <p id={helperId} className="text-xs text-text-muted">
            {helperText}
          </p>
        )}
      </div>
    );
  },
);

Textarea.displayName = 'Textarea';
