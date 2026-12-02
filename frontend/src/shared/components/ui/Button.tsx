import { CircleNotch } from '@phosphor-icons/react';
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'institutional';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingLabel?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-blue-interactive text-text-on-brand border border-transparent hover:bg-brand-blue-hover active:bg-brand-blue-active',
  secondary:
    'bg-surface-primary text-text-primary border border-border-strong hover:bg-surface-tertiary active:bg-surface-tertiary',
  ghost:
    'bg-transparent text-text-secondary border border-transparent hover:bg-surface-tertiary hover:text-text-primary active:bg-surface-tertiary',
  destructive:
    'bg-danger-solid-bg text-danger-solid-fg border border-transparent hover:bg-danger-solid-hover active:brightness-95',
  institutional:
    'bg-brand-gold text-text-on-gold border border-transparent hover:bg-brand-gold-hover active:brightness-95',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-[15px] gap-2',
};

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

export function getButtonClasses({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className,
}: ButtonStyleOptions = {}): string {
  return cn(
    'inline-flex items-center justify-center rounded-[var(--radius-control)] font-medium leading-[1.2]',
    'transition-colors duration-[150ms] select-none whitespace-nowrap',
    'disabled:bg-surface-disabled disabled:text-text-disabled disabled:border-border-default disabled:cursor-not-allowed disabled:pointer-events-none',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    fullWidth && 'w-full',
    className,
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      loadingLabel,
      leftIcon,
      rightIcon,
      fullWidth = false,
      disabled,
      type = 'button',
      className,
      children,
      ...rest
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={getButtonClasses({ variant, size, fullWidth, className })}
        {...rest}
      >
        {loading ? (
          <CircleNotch size={18} className="animate-spin shrink-0" aria-hidden="true" />
        ) : (
          leftIcon && (
            <span className="inline-flex shrink-0 items-center" aria-hidden="true">
              {leftIcon}
            </span>
          )
        )}

        <span>{loading && loadingLabel ? loadingLabel : children}</span>

        {!loading && rightIcon && (
          <span className="inline-flex shrink-0 items-center" aria-hidden="true">
            {rightIcon}
          </span>
        )}
      </button>
    );
  },
);

Button.displayName = 'Button';
