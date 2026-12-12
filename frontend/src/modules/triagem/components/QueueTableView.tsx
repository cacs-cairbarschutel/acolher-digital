import { CaretDown, CaretUp, CaretUpDown } from '@phosphor-icons/react';
import { cn } from '../../../shared/utils/cn';
import { formatWaitLabel, getDaysWaiting } from '../../../shared/utils/date';
import type { QueuePatient, QueueSortField, SortDirection } from '../types/triagem';
import { getDocumentationState } from '../utils/triagem';
import { QueueRowActions } from './QueueRowActions';
import { DocumentationStateBadge, PriorityBadge } from './TriageBadges';
import type { TriagemDrawerTab } from './TriagemInspectionDrawer';

export interface QueueTableViewProps {
  items: readonly QueuePatient[];
  isDismissedView: boolean;
  canTriageAndMatch: boolean;
  sortField: QueueSortField;
  sortDirection: SortDirection;
  onSort: (field: QueueSortField) => void;
  onInspect: (queueId: string, tab: TriagemDrawerTab) => void;
  onMatch: (queueId: string) => void;
  onDismiss: (queueId: string) => void;
  onReactivate: (queueId: string) => void;
}

const SORTABLE_COLUMNS: ReadonlyArray<{
  field: QueueSortField;
  label: string;
  nowrap?: boolean;
}> = [
  { field: 'nome', label: 'Paciente' },
  { field: 'dataInscricao', label: 'Inscrição', nowrap: true },
  { field: 'prioridade', label: 'Prioridade', nowrap: true },
  { field: 'tcle', label: 'Documentação', nowrap: true },
  { field: 'origem', label: 'Origem' },
];

/**
 * Tabela desktop ordenável (>= md) da Fila de Triagem.
 * Respeita regra 11.1: coluna Documentação exibe somente badge (sem botões inline)
 * e coluna Paciente exibe apenas nome e idade/telefone (sem código do prontuário).
 */
export function QueueTableView({
  items,
  isDismissedView,
  canTriageAndMatch,
  sortField,
  sortDirection,
  onSort,
  onInspect,
  onMatch,
  onDismiss,
  onReactivate,
}: QueueTableViewProps) {
  function renderSortIcon(field: QueueSortField) {
    if (sortField !== field) {
      return <CaretUpDown size={14} className="text-text-muted/70" aria-hidden="true" />;
    }
    return sortDirection === 'asc' ? (
      <CaretUp size={14} className="text-brand-blue-interactive" aria-hidden="true" />
    ) : (
      <CaretDown size={14} className="text-brand-blue-interactive" aria-hidden="true" />
    );
  }

  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-border-default bg-surface-secondary text-[13px] font-semibold text-text-muted select-none">
            {SORTABLE_COLUMNS.map((column) => (
              <th
                key={column.field}
                scope="col"
                aria-sort={
                  sortField === column.field
                    ? sortDirection === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : 'none'
                }
                className={cn('px-3 py-3 xl:px-4', column.nowrap && 'whitespace-nowrap')}
              >
                <button
                  type="button"
                  onClick={() => onSort(column.field)}
                  className="inline-flex items-center gap-1.5 text-text-muted hover:text-text-primary"
                >
                  <span>{column.label}</span>
                  {renderSortIcon(column.field)}
                </button>
              </th>
            ))}
            <th scope="col" className="whitespace-nowrap px-3 py-3 text-right xl:px-4">
              Ações
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-default text-sm">
          {items.map((item) => {
            const daysWaiting = getDaysWaiting(item.dataInscricao);
            const docState = getDocumentationState(item);
            return (
              <tr
                key={item.id}
                className="bg-surface-primary transition-colors duration-[150ms] hover:bg-surface-tertiary/60"
              >
                <td className="px-3 py-3.5 xl:px-4">
                  <button
                    type="button"
                    onClick={() => onInspect(item.id, canTriageAndMatch ? 'triagem' : 'dados')}
                    className="text-left font-semibold leading-snug text-text-primary hover:text-brand-blue-interactive hover:underline underline-offset-2"
                  >
                    {item.nome}
                  </button>
                  <p className="mt-0.5 text-xs text-text-muted tabular-nums">
                    {item.idade} anos • {item.telefone}
                  </p>
                </td>

                <td className="whitespace-nowrap px-3 py-3.5 tabular-nums xl:px-4">
                  <p className="font-medium text-text-primary">{item.dataInscricao}</p>
                  <p
                    className={cn(
                      'mt-0.5 text-xs',
                      !item.desfecho && daysWaiting >= 5
                        ? 'font-medium text-warning-fg'
                        : 'text-text-muted',
                    )}
                  >
                    {item.desfecho
                      ? `Encerrado: ${item.desfecho.registradoEm}`
                      : formatWaitLabel(daysWaiting)}
                  </p>
                </td>

                <td className="whitespace-nowrap px-3 py-3.5 xl:px-4">
                  <PriorityBadge priority={item.prioridade} urgenciaAguda={item.urgenciaAguda} />
                </td>

                <td className="whitespace-nowrap px-3 py-3.5 xl:px-4">
                  <DocumentationStateBadge state={docState} />
                  {item.desfecho && (
                    <p className="mt-1 max-w-[180px] truncate text-xs font-medium text-danger-fg">
                      {item.desfecho.motivo}
                    </p>
                  )}
                </td>

                <td className="max-w-[170px] px-3 py-3.5 text-[13px] leading-snug text-text-secondary xl:px-4">
                  {item.origem}
                </td>

                <td className="whitespace-nowrap px-3 py-3.5 text-right xl:px-4">
                  <QueueRowActions
                    patient={item}
                    isDismissedView={isDismissedView}
                    canTriageAndMatch={canTriageAndMatch}
                    layout="desktop"
                    onInspect={onInspect}
                    onMatch={onMatch}
                    onDismiss={onDismiss}
                    onReactivate={onReactivate}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
