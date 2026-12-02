import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface SectionHeadingProps {
  as?: 'h2' | 'h3' | 'h4';
  children: ReactNode;
  className?: string;
}

/**
 * Cabeçalho padronizado para agrupamentos internos de fichas e formulários.
 */
export function SectionHeading({ as: Tag = 'h3', children, className }: SectionHeadingProps) {
  return (
    <Tag
      className={cn(
        'text-xs font-semibold uppercase tracking-[0.06em] text-text-muted',
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export interface DetailFieldProps {
  label: string;
  value: ReactNode;
  fullWidth?: boolean;
  tabular?: boolean;
  density?: 'default' | 'compact';
  valueClassName?: string;
  className?: string;
}

/**
 * Par semântico Label + Valor reutilizável em fichas cadastrais, clínicas e resumos de drawers.
 */
export function DetailField({
  label,
  value,
  fullWidth = false,
  tabular = false,
  density = 'default',
  valueClassName,
  className,
}: DetailFieldProps) {
  return (
    <div className={cn(fullWidth && 'sm:col-span-2', className)}>
      <dt className="text-xs font-medium text-text-muted">{label}</dt>
      <dd
        className={cn(
          'mt-0.5 font-medium leading-snug text-text-primary',
          density === 'compact' ? 'text-xs' : 'text-sm',
          tabular && 'tabular-nums',
          valueClassName,
        )}
      >
        {value}
      </dd>
    </div>
  );
}
