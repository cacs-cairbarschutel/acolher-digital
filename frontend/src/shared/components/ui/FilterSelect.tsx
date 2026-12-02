import { CaretDown } from '@phosphor-icons/react';
import type { SelectHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import type { SelectOption } from './Select';

export interface FilterSelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  options: readonly SelectOption[];
  size?: 'sm' | 'md';
  containerClassName?: string;
}

/**
 * Seletor compacto para barras de filtro e ordenação de listagens,
 * mantendo aparência consistente em todos os navegadores (sem seta nativa duplicada).
 */
export function FilterSelect({
  options,
  size = 'md',
  containerClassName,
  className,
  ...rest
}: FilterSelectProps) {
  return (
    <div className={cn('relative', containerClassName)}>
      <select
        className={cn(
          'w-full cursor-pointer appearance-none [-webkit-appearance:none] [-moz-appearance:none] bg-none',
          'rounded-[var(--radius-control)] border border-border-strong bg-surface-control pl-3 pr-8',
          'font-medium text-text-primary transition-colors duration-[150ms]',
          'hover:border-brand-blue-interactive/70 focus:border-brand-blue-interactive',
          size === 'sm' ? 'h-9 text-xs' : 'h-10 text-[13px]',
          className,
        )}
        {...rest}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>
      <CaretDown
        size={14}
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted"
      />
    </div>
  );
}
