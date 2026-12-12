import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  error?: string;
  rightAdornment?: ReactNode;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      helperText,
      error,
      rightAdornment,
      required,
      disabled,
      readOnly,
      id,
      className,
      containerClassName,
      ...rest
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const helperId = helperText ? `${inputId}-helper` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;
    const describedBy = [errorId, helperId].filter(Boolean).join(' ') || undefined;

    return (
      <div className={cn('flex flex-col gap-1.5', containerClassName)}>
        <label
          htmlFor={inputId}
          className="text-sm font-medium leading-[1.4] text-text-secondary"
        >
          <span>{label}</span>
          {required && (
            <span className="ml-1 text-xs font-normal text-text-muted">(obrigatório)</span>
          )}
        </label>

        <div className="relative flex items-center">
          <input
            ref={ref}
            id={inputId}
            required={required}
            disabled={disabled}
            readOnly={readOnly}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={cn(
              'h-10 w-full rounded-[var(--radius-control)] border px-3 text-sm text-text-primary',
              'placeholder:text-text-muted transition-colors duration-[150ms]',
              'focus:border-brand-blue-interactive',
              rightAdornment && 'pr-11',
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
          {rightAdornment && (
            <div className="absolute right-1.5 flex items-center">{rightAdornment}</div>
          )}
        </div>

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

Input.displayName = 'Input';
