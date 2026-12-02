import { ArrowCounterClockwise, X } from '@phosphor-icons/react';
import { Button } from './Button';

export interface ActiveFilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

export interface FilterChipsBarProps {
  chips: readonly ActiveFilterChip[];
  onClearAll: () => void;
}

/**
 * Faixa padronizada de chips removíveis de filtros ativos (DESIGN_v3.md Seção 9.5).
 */
export function FilterChipsBar({ chips, onClearAll }: FilterChipsBarProps) {
  if (chips.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-default pt-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {chips.map((chip) => (
          <span
            key={chip.key}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-info-border bg-brand-blue-soft py-1 pl-2.5 pr-1.5 text-xs font-medium text-brand-blue-interactive"
          >
            <span>{chip.label}</span>
            <button
              type="button"
              onClick={chip.onRemove}
              aria-label={`Remover filtro ${chip.label}`}
              className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-surface-primary/50"
            >
              <X size={12} aria-hidden="true" />
            </button>
          </span>
        ))}
      </div>

      <Button
        variant="ghost"
        size="sm"
        leftIcon={<ArrowCounterClockwise size={15} />}
        onClick={onClearAll}
      >
        Limpar filtros
      </Button>
    </div>
  );
}
