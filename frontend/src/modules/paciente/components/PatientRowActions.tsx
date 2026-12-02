import {
  ArrowCounterClockwise,
  ArrowsClockwise,
  FileText,
  IdentificationCard,
  Trash,
  UserMinus,
} from '@phosphor-icons/react';
import { Button } from '../../../shared/components/ui/Button';
import type { ActivePatient } from '../types/paciente';

export interface PatientRowActionsProps {
  patient: ActivePatient;
  hasClinicalAccess: boolean;
  canReassign: boolean;
  layout: 'desktop' | 'mobile';
  onOpenRecord: (patientId: string) => void;
  onReassign: (patientId: string) => void;
  onOpenOutcome: (patientId: string) => void;
  onReactivate: (patientId: string) => void;
  onRequestDelete: (patientId: string) => void;
}

/**
 * Ações por linha/card da tela Pacientes com controle RBAC unificado.
 * - Perfis clínicos (`PSICOLOGO_VOLUNTARIO`, `COORDENACAO_TECNICA`): exibem "Prontuário".
 * - Perfil administrativo (`COORDENACAO_ADMINISTRATIVA`): exibe "Ficha" (sem acesso a PEP).
 */
export function PatientRowActions({
  patient,
  hasClinicalAccess,
  canReassign,
  layout,
  onOpenRecord,
  onReassign,
  onOpenOutcome,
  onReactivate,
  onRequestDelete,
}: PatientRowActionsProps) {
  const flexClass = layout === 'mobile' ? 'flex-1 min-w-[96px]' : undefined;
  const recordLabel = hasClinicalAccess ? 'Prontuário' : 'Ficha';
  const recordIcon = hasClinicalAccess ? <FileText size={16} /> : <IdentificationCard size={16} />;

  if (patient.status === 'Ativo') {
    return (
      <>
        <Button
          variant="primary"
          size="sm"
          leftIcon={recordIcon}
          onClick={() => onOpenRecord(patient.id)}
          className={flexClass}
        >
          {recordLabel}
        </Button>

        {canReassign && (
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<ArrowsClockwise size={16} />}
            onClick={() => onReassign(patient.id)}
            className={flexClass}
          >
            Remanejar
          </Button>
        )}

        <Button
          variant="ghost"
          size="sm"
          leftIcon={<UserMinus size={16} />}
          onClick={() => onOpenOutcome(patient.id)}
          aria-label={`Registrar desfecho para ${patient.nome}`}
          className={
            layout === 'mobile'
              ? 'flex-1 min-w-[96px] border border-danger-border bg-danger-bg text-danger-fg hover:bg-danger-bg/80'
              : 'text-danger-fg hover:bg-danger-bg hover:text-danger-fg'
          }
        >
          Desfecho
        </Button>
      </>
    );
  }

  if (patient.status === 'Interrompido') {
    return (
      <>
        <Button
          variant="secondary"
          size="sm"
          leftIcon={recordIcon}
          onClick={() => onOpenRecord(patient.id)}
          className={flexClass}
        >
          {recordLabel}
        </Button>

        <Button
          variant="primary"
          size="sm"
          leftIcon={<ArrowCounterClockwise size={16} />}
          onClick={() => onReactivate(patient.id)}
          className={flexClass}
        >
          Reativar
        </Button>

        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Trash size={16} />}
          onClick={() => onRequestDelete(patient.id)}
          aria-label={`Excluir ${patient.nome}`}
          className={
            layout === 'mobile'
              ? 'border border-danger-border bg-danger-bg text-danger-fg hover:bg-danger-bg/80'
              : 'text-danger-fg hover:bg-danger-bg hover:text-danger-fg'
          }
        >
          {layout === 'desktop' ? 'Excluir' : ''}
        </Button>
      </>
    );
  }

  return (
    <>
      <Button
        variant="primary"
        size="sm"
        leftIcon={recordIcon}
        onClick={() => onOpenRecord(patient.id)}
        className={flexClass}
      >
        {recordLabel}
      </Button>

      <Button
        variant="ghost"
        size="sm"
        leftIcon={<Trash size={16} />}
        onClick={() => onRequestDelete(patient.id)}
        aria-label={`Excluir ${patient.nome}`}
        className={
          layout === 'mobile'
            ? 'border border-danger-border bg-danger-bg text-danger-fg hover:bg-danger-bg/80'
            : 'text-danger-fg hover:bg-danger-bg hover:text-danger-fg'
        }
      >
        Excluir
      </Button>
    </>
  );
}
