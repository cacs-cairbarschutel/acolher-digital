import {
  Archive,
  ArrowCounterClockwise,
  ArrowsClockwise,
  FileText,
  IdentificationCard,
  UserMinus,
} from '@phosphor-icons/react';
import { Button } from '../../../shared/components/ui/Button';
import type { ActivePatient } from '../types/paciente';

export interface PatientRowActionsProps {
  patient: ActivePatient;
  hasClinicalAccess: boolean;
  canReassign: boolean;
  canManageOutcomes: boolean;
  layout: 'desktop' | 'mobile';
  onOpenRecord: (patientId: string) => void;
  onReassign: (patientId: string) => void;
  onOpenOutcome: (patientId: string) => void;
  onReactivate: (patientId: string) => void;
  onRequestArchive: (patientId: string) => void;
}

/**
 * Ações por linha/card da tela Pacientes com controle RBAC unificado.
 * - Perfis clínicos (`PSICOLOGO_VOLUNTARIO`, `COORDENACAO_TECNICA`): exibem "Prontuário".
 * - Perfil administrativo (`COORDENACAO_ADMINISTRATIVA`): exibe "Ficha" (sem acesso a PEP).
 * - Proibida exclusão física (`RNF-05` / `RN-04`): somente arquivamento lógico para ciclos encerrados.
 */
export function PatientRowActions({
  patient,
  hasClinicalAccess,
  canReassign,
  canManageOutcomes,
  layout,
  onOpenRecord,
  onReassign,
  onOpenOutcome,
  onReactivate,
  onRequestArchive,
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

        {canManageOutcomes && (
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
        )}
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

        {canManageOutcomes && (
          <>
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
              leftIcon={<Archive size={16} />}
              onClick={() => onRequestArchive(patient.id)}
              aria-label={`Arquivar ${patient.nome}`}
            >
              {layout === 'desktop' ? 'Arquivar' : ''}
            </Button>
          </>
        )}
      </>
    );
  }

  if (patient.status === 'Concluído') {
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

        {canManageOutcomes && (
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Archive size={16} />}
            onClick={() => onRequestArchive(patient.id)}
            aria-label={`Arquivar ${patient.nome}`}
            className={flexClass}
          >
            Arquivar
          </Button>
        )}
      </>
    );
  }

  // Arquivado: somente visualização de guarda arquivística (CFP 5 anos)
  return (
    <Button
      variant="secondary"
      size="sm"
      leftIcon={recordIcon}
      onClick={() => onOpenRecord(patient.id)}
      className={flexClass}
    >
      {recordLabel}
    </Button>
  );
}
