import { CheckCircle, Clock, WarningCircle, XCircle } from '@phosphor-icons/react';
import { Badge, type BadgeVariant } from '../../../shared/components/ui/Badge';
import type {
  PatientCareStatus,
  PatientDocumentStatus,
  SessionPresence,
} from '../types/paciente';

const STATUS_BADGE_MAP: Record<PatientCareStatus, { variant: BadgeVariant; label: string }> = {
  Ativo: { variant: 'success', label: 'Ativo' },
  Concluído: { variant: 'info', label: 'Concluído' },
  Interrompido: { variant: 'danger', label: 'Interrompido' },
};

export function PatientStatusBadge({ status }: { status: PatientCareStatus }) {
  const meta = STATUS_BADGE_MAP[status];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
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
          <CheckCircle size={13} />
        ) : presence === 'Falta Justificada' ? (
          <WarningCircle size={13} />
        ) : (
          <XCircle size={13} />
        )
      }
    >
      {meta.label}
    </Badge>
  );
}

const DOC_STATUS_MAP: Record<PatientDocumentStatus, BadgeVariant> = {
  Aprovado: 'success',
  Anexado: 'info',
  Assinado: 'info',
  Pendente: 'warning',
};

export function PatientDocumentStatusBadge({ status }: { status: PatientDocumentStatus }) {
  return (
    <Badge
      variant={DOC_STATUS_MAP[status]}
      icon={status === 'Aprovado' ? <CheckCircle size={13} /> : <Clock size={13} />}
    >
      {status}
    </Badge>
  );
}
