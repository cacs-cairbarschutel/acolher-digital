import {
  ArrowDown,
  ArrowUp,
  CheckCircle,
  Clock,
  Equals,
  Warning,
  WarningOctagon,
} from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Badge, type BadgeVariant } from '../../../shared/components/ui/Badge';
import type { QueueDocumentationState, TriagePriority } from '../types/triagem';

const PRIORITY_META: Record<TriagePriority, { variant: BadgeVariant; icon: ReactNode }> = {
  Alta: {
    variant: 'warning',
    icon: <ArrowUp size={13} weight="bold" />,
  },
  Média: {
    variant: 'info',
    icon: <Equals size={13} weight="bold" />,
  },
  Baixa: {
    variant: 'neutral',
    icon: <ArrowDown size={13} weight="bold" />,
  },
};

export function PriorityBadge({
  priority,
  urgenciaAguda = false,
}: {
  priority: TriagePriority;
  urgenciaAguda?: boolean;
}) {
  const meta = PRIORITY_META[priority];
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Badge variant={meta.variant} icon={meta.icon}>
        {priority}
      </Badge>
      {urgenciaAguda && (
        <Badge variant="danger" icon={<WarningOctagon size={13} weight="fill" />}>
          Urgência
        </Badge>
      )}
    </span>
  );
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
