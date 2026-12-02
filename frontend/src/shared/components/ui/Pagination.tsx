import { useId } from 'react';
import { Button } from './Button';

export type PageSizeOption = number | 'all';

export interface PaginationProps {
  totalItems: number;
  page: number;
  pageSize: PageSizeOption;
  itemLabelSingular?: string;
  itemLabelPlural?: string;
  pageSizeOptions?: readonly number[];
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: PageSizeOption) => void;
}

/**
 * Barra reutilizável de paginação e tamanho de página para tabelas e listagens.
 */
export function Pagination({
  totalItems,
  page,
  pageSize,
  itemLabelSingular = 'registro',
  itemLabelPlural = 'registros',
  pageSizeOptions = [5, 10, 15, 25],
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const selectId = useId();
  const effectivePageSize = pageSize === 'all' ? Math.max(1, totalItems) : pageSize;
  const totalPages = Math.max(1, Math.ceil(totalItems / effectivePageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (safePage - 1) * effectivePageSize;
  const endIndex = Math.min(startIndex + effectivePageSize, totalItems);

  const label = totalItems === 1 ? itemLabelSingular : itemLabelPlural;

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-border-default bg-surface-secondary px-4 py-3 text-xs text-text-muted sm:flex-row">
      <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
        <span className="font-medium tabular-nums">
          {totalItems === 0
            ? `Exibindo 0 ${itemLabelPlural}`
            : `Exibindo ${startIndex + 1}–${endIndex} de ${totalItems} ${label}`}
        </span>

        <div className="flex items-center gap-1.5">
          <label htmlFor={selectId} className="font-medium text-text-muted">
            Itens por página:
          </label>
          <select
            id={selectId}
            value={String(pageSize)}
            onChange={(event) => {
              const raw = event.target.value;
              onPageSizeChange(raw === 'all' ? 'all' : Number.parseInt(raw, 10));
            }}
            className="h-8 rounded-[var(--radius-control)] border border-border-strong bg-surface-control px-2 text-xs font-medium text-text-primary tabular-nums"
          >
            {pageSizeOptions.map((option) => (
              <option key={option} value={String(option)}>
                {option}
              </option>
            ))}
            <option value="all">Todos</option>
          </select>
        </div>
      </div>

      {totalPages > 1 && (
        <nav aria-label="Paginação da listagem" className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            disabled={safePage <= 1}
            onClick={() => onPageChange(Math.max(1, safePage - 1))}
          >
            Anterior
          </Button>
          <span className="px-2 font-medium text-text-primary tabular-nums">
            Página {safePage} de {totalPages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          >
            Próxima
          </Button>
        </nav>
      )}
    </div>
  );
}
