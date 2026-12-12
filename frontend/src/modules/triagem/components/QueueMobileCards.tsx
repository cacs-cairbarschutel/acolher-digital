import { formatWaitLabel, getDaysWaiting } from '../../../shared/utils/date';
import type { QueuePatient } from '../types/triagem';
import { getDocumentationState } from '../utils/triagem';
import { QueueRowActions } from './QueueRowActions';
import { DocumentationStateBadge, PriorityBadge } from './TriageBadges';
import type { TriagemDrawerTab } from './TriagemInspectionDrawer';

export interface QueueMobileCardsProps {
  items: readonly QueuePatient[];
  isDismissedView: boolean;
  canTriageAndMatch: boolean;
  onInspect: (queueId: string, tab: TriagemDrawerTab) => void;
  onMatch: (queueId: string) => void;
  onDismiss: (queueId: string) => void;
  onReactivate: (queueId: string) => void;
}

/**
 * Apresentação responsiva em cards (< md) da Fila de Triagem.
 */
export function QueueMobileCards({
  items,
  isDismissedView,
  canTriageAndMatch,
  onInspect,
  onMatch,
  onDismiss,
  onReactivate,
}: QueueMobileCardsProps) {
  return (
    <div className="divide-y divide-border-default md:hidden">
      {items.map((item) => {
        const daysWaiting = getDaysWaiting(item.dataInscricao);
        const docState = getDocumentationState(item);
        return (
          <article key={item.id} className="space-y-3 bg-surface-primary p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => onInspect(item.id, canTriageAndMatch ? 'triagem' : 'dados')}
                  className="text-left text-sm font-semibold text-text-primary hover:text-brand-blue-interactive hover:underline underline-offset-2"
                >
                  {item.nome}
                </button>
                <p className="mt-0.5 text-xs text-text-muted tabular-nums">
                  {item.idade} anos • {item.telefone}
                </p>
              </div>
              <PriorityBadge priority={item.prioridade} urgenciaAguda={item.urgenciaAguda} />
            </div>

            <dl className="space-y-2 rounded-[var(--radius-control)] border border-border-default bg-surface-secondary p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-text-muted">Inscrição</dt>
                <dd className="text-right tabular-nums">
                  <strong className="font-medium text-text-primary">{item.dataInscricao}</strong>{' '}
                  <span className="text-text-muted">
                    (
                    {item.desfecho
                      ? `Encerrado: ${item.desfecho.registradoEm}`
                      : formatWaitLabel(daysWaiting)}
                    )
                  </span>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-text-muted">Documentação</dt>
                <dd>
                  <DocumentationStateBadge state={docState} />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-text-muted">Origem</dt>
                <dd className="text-right text-text-secondary">{item.origem}</dd>
              </div>
              {item.desfecho && (
                <div className="border-t border-border-default pt-2 text-danger-fg">
                  <strong>Desfecho:</strong> {item.desfecho.motivo}
                </div>
              )}
            </dl>

            <QueueRowActions
              patient={item}
              isDismissedView={isDismissedView}
              canTriageAndMatch={canTriageAndMatch}
              layout="mobile"
              onInspect={onInspect}
              onMatch={onMatch}
              onDismiss={onDismiss}
              onReactivate={onReactivate}
            />
          </article>
        );
      })}
    </div>
  );
}
