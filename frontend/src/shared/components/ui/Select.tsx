import { CaretDown } from '@phosphor-icons/react';
import { forwardRef, useId, type SelectHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: readonly SelectOption[];
  placeholder?: string;
  helperText?: string;
  error?: string;
  readOnly?: boolean;
  containerClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      options,
      placeholder,
      helperText,
      error,
      required,
      disabled,
      readOnly = false,
      id,
      className,
      containerClassName,
      onChange,
      ...rest
    },
    ref,
  ) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const helperId = helperText ? `${selectId}-helper` : undefined;
    const errorId = error ? `${selectId}-error` : undefined;
    const describedBy = [errorId, helperId].filter(Boolean).join(' ') || undefined;

    return (
      <div className={cn('flex flex-col gap-1.5', containerClassName)}>
        <label
          htmlFor={selectId}
          className="text-sm font-medium leading-[1.4] text-text-secondary"
        >
          <span>{label}</span>
          {required && (
            <span className="ml-1 text-xs font-normal text-text-muted">(obrigatório)</span>
          )}
        </label>

        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            required={required}
            disabled={disabled}
            aria-readonly={readOnly || undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            onChange={(event) => {
              if (readOnly) {
                event.preventDefault();
                return;
              }
              onChange?.(event);
            }}
            className={cn(
              'h-10 w-full appearance-none [-webkit-appearance:none] [-moz-appearance:none] bg-none',
              'rounded-[var(--radius-control)] border pl-3 pr-9 text-sm text-text-primary',
              'transition-colors duration-[150ms] focus:border-brand-blue-interactive',
              error
                ? 'border-border-error bg-danger-bg/40'
                : readOnly
                  ? 'border-border-default bg-surface-tertiary text-text-secondary pointer-events-none'
                  : 'border-border-strong bg-surface-control hover:border-brand-blue-interactive',
              disabled &&
                'border-border-default bg-surface-disabled text-text-disabled cursor-not-allowed',
              className,
            )}
            {...rest}
          >
            {placeholder && (
              <option value="" disabled={required}>
                {placeholder}
              </option>
            )}
            {options.map((option) => (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            ))}
          </select>

          <CaretDown
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted"
          />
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

Select.displayName = 'Select';
