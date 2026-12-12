import {
  Archive,
  CheckCircle,
  FlagCheckered,
  Prohibit,
  WarningCircle,
  XCircle,
} from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Badge, type BadgeVariant } from '../../../shared/components/ui/Badge';
import type { PatientCareStatus, SessionPresence } from '../types/paciente';

const STATUS_BADGE_MAP: Record<
  PatientCareStatus,
  { variant: BadgeVariant; label: string; icon: ReactNode }
> = {
  Ativo: {
    variant: 'success',
    label: 'Ativo',
    icon: <CheckCircle size={13} weight="fill" aria-hidden="true" />,
  },
  Concluído: {
    variant: 'info',
    label: 'Concluído',
    icon: <FlagCheckered size={13} aria-hidden="true" />,
  },
  Interrompido: {
    variant: 'danger',
    label: 'Interrompido',
    icon: <Prohibit size={13} aria-hidden="true" />,
  },
  Arquivado: {
    variant: 'neutral',
    label: 'Arquivado',
    icon: <Archive size={13} aria-hidden="true" />,
  },
};

export function PatientStatusBadge({ status }: { status: PatientCareStatus }) {
  const meta = STATUS_BADGE_MAP[status];
  return (
    <Badge variant={meta.variant} icon={meta.icon}>
      {meta.label}
    </Badge>
  );
}

const PRESENCE_BADGE_MAP: Record<
  SessionPresence,
  { variant: BadgeVariant; label: string }
> = {
  Presente: { variant: 'success', label: 'Presente' },
  'Falta Justificada': { variant: 'warning', label: 'Falta justificada' },
  'Falta Injustificada': { variant: 'danger', label: 'Falta injustificada' },
};

export function SessionPresenceBadge({ presence }: { presence: SessionPresence }) {
  const meta = PRESENCE_BADGE_MAP[presence];
  return (
    <Badge
      variant={meta.variant}
      icon={
        presence === 'Presente' ? (
          <CheckCircle size={13} aria-hidden="true" />
        ) : presence === 'Falta Justificada' ? (
          <WarningCircle size={13} aria-hidden="true" />
        ) : (
          <XCircle size={13} aria-hidden="true" />
        )
      }
    >
      {meta.label}
    </Badge>
  );
}
