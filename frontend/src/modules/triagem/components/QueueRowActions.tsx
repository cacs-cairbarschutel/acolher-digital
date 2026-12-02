import {
  ArrowCounterClockwise,
  ClipboardText,
  Prohibit,
  UserPlus,
} from '@phosphor-icons/react';
import { Can } from '../../../shared/components/auth/Can';
import { Button } from '../../../shared/components/ui/Button';
import { PERMISSIONS } from '../../../shared/types/permissions';
import { cn } from '../../../shared/utils/cn';
import type { QueuePatient } from '../types/triagem';
import type { TriagemDrawerTab } from './TriagemInspectionDrawer';

export interface QueueRowActionsProps {
  patient: QueuePatient;
  isDismissedView: boolean;
  canTriageAndMatch: boolean;
  layout?: 'desktop' | 'mobile';
  onInspect: (queueId: string, tab: TriagemDrawerTab) => void;
  onMatch: (queueId: string) => void;
  onDismiss: (queueId: string) => void;
  onReactivate: (queueId: string) => void;
}

/**
 * Unifica os botões de ação RBAC de cada registro da fila (desktop e mobile).
 */
export function QueueRowActions({
  patient,
  isDismissedView,
  canTriageAndMatch,
  layout = 'desktop',
  onInspect,
  onMatch,
  onDismiss,
  onReactivate,
}: QueueRowActionsProps) {
  const isMobile = layout === 'mobile';
  const itemClass = isMobile ? 'flex-1' : undefined;

  return (
    <div
      className={cn(
        isMobile ? 'flex flex-wrap gap-2' : 'inline-flex items-center justify-end gap-1.5',
      )}
    >
      {isDismissedView ? (
        <>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<ClipboardText size={16} />}
            onClick={() => onInspect(patient.id, 'triagem')}
            className={itemClass}
          >
            {canTriageAndMatch ? 'Triagem' : 'Inspecionar'}
          </Button>
          <Can permission={PERMISSIONS.FILA_TRIAGEM_TRIAR_VINCULAR}>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<ArrowCounterClockwise size={16} />}
              onClick={() => onReactivate(patient.id)}
              className={itemClass}
            >
              Reativar
            </Button>
          </Can>
        </>
      ) : (
        <>
          <Can permission={PERMISSIONS.FILA_TRIAGEM_TRIAR_VINCULAR}>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<UserPlus size={16} />}
              onClick={() => onMatch(patient.id)}
              className={itemClass}
            >
              Vincular
            </Button>
          </Can>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<ClipboardText size={16} />}
            onClick={() =>
              onInspect(patient.id, canTriageAndMatch ? 'triagem' : 'documentos')
            }
            className={itemClass}
          >
            {canTriageAndMatch ? 'Triagem' : 'Inspecionar'}
          </Button>
          <Can permission={PERMISSIONS.FILA_TRIAGEM_TRIAR_VINCULAR}>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Prohibit size={16} className="text-danger-icon" />}
              aria-label={`Registrar desfecho para ${patient.nome}`}
              onClick={() => onDismiss(patient.id)}
              className={cn('text-danger-fg hover:bg-danger-bg', itemClass)}
            >
              Desfecho
            </Button>
          </Can>
        </>
      )}
    </div>
  );
}
