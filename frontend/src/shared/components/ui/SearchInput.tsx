import { MagnifyingGlass } from '@phosphor-icons/react';
import type { InputHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  size?: 'sm' | 'md';
  containerClassName?: string;
}

/**
 * Campo de busca padronizado conforme tokens do DESIGN_v3.md.
 */
export function SearchInput({
  size = 'md',
  containerClassName,
  className,
  ...rest
}: SearchInputProps) {
  return (
    <div className={cn('relative min-w-0 flex-1', containerClassName)}>
      <MagnifyingGlass
        size={size === 'sm' ? 15 : 16}
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
      />
      <input
        type="search"
        className={cn(
          'w-full rounded-[var(--radius-control)] border border-border-strong bg-surface-control pl-9 pr-3',
          'text-text-primary placeholder:text-text-muted transition-colors duration-[150ms]',
          'hover:border-brand-blue-interactive/70 focus:border-brand-blue-interactive',
          size === 'sm' ? 'h-9 text-xs' : 'h-10 text-sm',
          className,
        )}
        {...rest}
      />
    </div>
  );
}
