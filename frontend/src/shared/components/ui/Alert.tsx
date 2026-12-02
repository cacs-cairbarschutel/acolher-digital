import { CheckCircle, Info, Warning, WarningCircle } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger' | 'neutral';

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  className?: string;
}

const VARIANT_CONFIG: Record<
  AlertVariant,
  { container: string; iconColor: string; icon: ReactNode; role: 'alert' | 'status' }
> = {
  info: {
    container: 'bg-info-bg text-info-fg border-info-border',
    iconColor: 'text-info-icon',
    icon: <Info size={20} weight="fill" aria-hidden="true" />,
    role: 'status',
  },
  success: {
    container: 'bg-success-bg text-success-fg border-success-border',
    iconColor: 'text-success-icon',
    icon: <CheckCircle size={20} weight="fill" aria-hidden="true" />,
    role: 'status',
  },
  warning: {
    container: 'bg-warning-bg text-warning-fg border-warning-border',
    iconColor: 'text-warning-icon',
    icon: <Warning size={20} weight="fill" aria-hidden="true" />,
    role: 'alert',
  },
  danger: {
    container: 'bg-danger-bg text-danger-fg border-danger-border',
    iconColor: 'text-danger-icon',
    icon: <WarningCircle size={20} weight="fill" aria-hidden="true" />,
    role: 'alert',
  },
  neutral: {
    container: 'bg-neutral-bg text-neutral-fg border-neutral-border',
    iconColor: 'text-neutral-icon',
    icon: <Info size={20} aria-hidden="true" />,
    role: 'status',
  },
};

export function Alert({ variant = 'info', title, children, className }: AlertProps) {
  const config = VARIANT_CONFIG[variant];

  return (
    <div
      role={config.role}
      className={cn(
        'flex items-start gap-3 rounded-[var(--radius-control)] border px-4 py-3 text-sm leading-[1.5]',
        config.container,
        className,
      )}
    >
      <span className={cn('mt-0.5 shrink-0', config.iconColor)}>{config.icon}</span>
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className={cn(title && 'mt-0.5')}>{children}</div>
      </div>
    </div>
  );
}
