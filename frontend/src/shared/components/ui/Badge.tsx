import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

export type BadgeVariant =
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'brand'
  | 'institutional';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-neutral-bg text-neutral-fg border-neutral-border',
  info: 'bg-info-bg text-info-fg border-info-border',
  success: 'bg-success-bg text-success-fg border-success-border',
  warning: 'bg-warning-bg text-warning-fg border-warning-border',
  danger: 'bg-danger-bg text-danger-fg border-danger-border',
  brand: 'bg-brand-blue-soft text-brand-blue-interactive border-info-border',
  institutional: 'bg-brand-gold-soft text-brand-gold-soft-fg border-warning-border',
};

const ICON_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'text-neutral-icon',
  info: 'text-info-icon',
  success: 'text-success-icon',
  warning: 'text-warning-icon',
  danger: 'text-danger-icon',
  brand: 'text-brand-blue-interactive',
  institutional: 'text-brand-gold-soft-fg',
};

/**
 * Indicador semântico com rótulo textual obrigatório.
 * Não reutilizar uma mesma variante para comunicar significados clínicos,
 * documentais e técnicos distintos no mesmo contexto (DESIGN_v3 Seção 3.4 e 8.6).
 */
export function Badge({ variant = 'neutral', icon, className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-2.5 py-0.5',
        'text-xs font-medium leading-[1.35] whitespace-nowrap',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...rest}
    >
      {icon && (
        <span
          className={cn('inline-flex shrink-0 items-center', ICON_CLASSES[variant])}
          aria-hidden="true"
        >
          {icon}
        </span>
      )}
      <span>{children}</span>
    </span>
  );
}
