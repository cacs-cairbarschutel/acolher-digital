import { CheckCircle, Clock, FileText, Warning } from '@phosphor-icons/react';
import { Badge, type BadgeVariant } from '../../../shared/components/ui/Badge';
import type {
  QueueDocumentationState,
  QueueDocumentStatus,
  TriagePriority,
} from '../types/triagem';

const PRIORITY_VARIANT: Record<TriagePriority, BadgeVariant> = {
  'Muito Alta': 'danger',
  Alta: 'warning',
  Média: 'info',
  Baixa: 'neutral',
};

export function PriorityBadge({ priority }: { priority: TriagePriority }) {
  return <Badge variant={PRIORITY_VARIANT[priority]}>{priority}</Badge>;
}

/**
 * Badge consolidado exibido na coluna Documentação da tabela (sem botões inline).
 */
export function DocumentationStateBadge({ state }: { state: QueueDocumentationState }) {
  if (state === 'Completa') {
    return (
      <Badge variant="success" icon={<CheckCircle size={14} weight="fill" />}>
        Completa
      </Badge>
    );
  }
  if (state === 'Em análise') {
    return (
      <Badge variant="info" icon={<Clock size={14} weight="fill" />}>
        Em análise
      </Badge>
    );
  }
  return (
    <Badge variant="warning" icon={<Warning size={14} weight="fill" />}>
      Pendente
    </Badge>
  );
}

export function DocumentItemStatusBadge({ status }: { status: QueueDocumentStatus }) {
  if (status === 'Aprovado') {
    return (
      <Badge variant="success" icon={<CheckCircle size={14} weight="fill" />}>
        Aprovado
      </Badge>
    );
  }
  if (status === 'Anexado' || status === 'Assinado') {
    return (
      <Badge variant="info" icon={<FileText size={14} />}>
        {status}
      </Badge>
    );
  }
  return (
    <Badge variant="warning" icon={<Warning size={14} weight="fill" />}>
      Pendente
    </Badge>
  );
}
