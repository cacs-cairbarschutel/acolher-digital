import { ArrowUUpLeft, Check, Trash } from '@phosphor-icons/react';
import { useEffect, useId, useState } from 'react';
import { Alert } from '../../../shared/components/ui/Alert';
import { Button } from '../../../shared/components/ui/Button';
import { Drawer } from '../../../shared/components/ui/Drawer';
import { DetailField } from '../../../shared/components/ui/SectionHeading';
import { Select, type SelectOption } from '../../../shared/components/ui/Select';
import { Textarea } from '../../../shared/components/ui/Textarea';
import { cn } from '../../../shared/utils/cn';
import type {
  ActivePatient,
  PatientOutcomeType,
  RegisterPatientOutcomePayload,
} from '../types/paciente';
import { PatientStatusBadge } from './PatientStatusBadge';

export interface PatientOutcomeDrawerProps {
  patient: ActivePatient | null;
  initialOutcome?: PatientOutcomeType | '';
  hasClinicalAccess: boolean;
  onClose: () => void;
  onConfirmOutcome: (payload: RegisterPatientOutcomePayload) => void;
}

const INTERRUPT_REASON_OPTIONS: readonly SelectOption[] = [
  { value: 'Abandono / 2 ou mais faltas consecutivas', label: 'Abandono / faltas consecutivas' },
  { value: 'Desistência informada pelo paciente', label: 'Desistência informada pelo paciente' },
  {
    value: 'Mudança de rotina / incompatibilidade temporária de horário',
    label: 'Incompatibilidade temporária de horário',
  },
  {
    value: 'Encaminhamento externo (CAPS / Rede Pública)',
    label: 'Encaminhamento externo (CAPS / Rede Pública)',
  },
];

interface OutcomeCardOption {
  value: PatientOutcomeType;
  title: string;
  description: string;
  danger?: boolean;
}

const CLINICAL_OUTCOMES: readonly OutcomeCardOption[] = [
  {
    value: 'Concluído',
    title: 'Alta clínica (Concluído)',
    description: 'Encerra o ciclo com objetivos atingidos e libera a vaga do psicólogo.',
  },
  {
    value: 'Interrompido',
    title: 'Interromper acompanhamento',
    description: 'Move o paciente para Interrompidos mantendo histórico e opção de reativação.',
  },
  {
    value: 'Excluir',
    title: 'Excluir paciente permanentemente',
    description: 'Remove o registro e o histórico da carteira (requer confirmação explícita).',
    danger: true,
  },
];

const ADMIN_OUTCOMES: readonly OutcomeCardOption[] = [
  {
    value: 'Desistência',
    title: 'Desistência informada pelo paciente',
    description: 'Registra a desistência operacional e libera o horário na agenda.',
  },
  {
    value: 'Encaminhamento Externo',
    title: 'Encaminhamento externo (CAPS / Rede Pública)',
    description: 'Encerra o vínculo no CACS por encaminhamento à rede pública.',
  },
  {
    value: 'Impossibilidade de Contato',
    title: 'Impossibilidade de contato após tentativas',
    description: 'Move para Interrompidos após tentativas sem retorno.',
  },
  {
    value: 'RetornarFila',
    title: 'Retornar para Fila de Triagem',
    description: 'Desvincula do psicólogo atual e encaminha de volta à triagem.',
  },
  {
    value: 'Excluir',
    title: 'Excluir paciente permanentemente',
    description: 'Remove o registro da carteira (requer confirmação explícita).',
    danger: true,
  },
];

/**
 * Drawer de desfecho do acompanhamento (Alta, Interrupção, Retorno à Fila ou Exclusão).
 * Respeita separação RBAC: perfil administrativo nunca pode registrar alta clínica.
 */
export function PatientOutcomeDrawer({
  patient,
  initialOutcome = '',
  hasClinicalAccess,
  onClose,
  onConfirmOutcome,
}: PatientOutcomeDrawerProps) {
  const [outcomeType, setOutcomeType] = useState<PatientOutcomeType | ''>('');
  const [interruptReason, setInterruptReason] = useState('');
  const [notes, setNotes] = useState('');
  const [outcomeError, setOutcomeError] = useState<string | undefined>(undefined);
  const [reasonError, setReasonError] = useState<string | undefined>(undefined);
  const [confirmDeleteStep, setConfirmDeleteStep] = useState(false);

  const radioName = useId();

  useEffect(() => {
    if (!patient) return;
    const safeInitial =
      !hasClinicalAccess && initialOutcome === 'Concluído' ? '' : initialOutcome;
    setOutcomeType(safeInitial);
    setInterruptReason('');
    setNotes('');
    setOutcomeError(undefined);
    setReasonError(undefined);
    setConfirmDeleteStep(safeInitial === 'Excluir');
  }, [patient, initialOutcome, hasClinicalAccess]);

  if (!patient) {
    return null;
  }

  const options = hasClinicalAccess ? CLINICAL_OUTCOMES : ADMIN_OUTCOMES;

  function handlePrimaryAction() {
    if (!patient) return;

    if (!outcomeType) {
      setOutcomeError('Selecione o tipo de desfecho antes de confirmar.');
      return;
    }

    if (outcomeType === 'Interrompido' && !interruptReason) {
      setReasonError('Selecione o motivo da interrupção.');
      return;
    }

    if (outcomeType === 'Excluir' && !confirmDeleteStep) {
      setConfirmDeleteStep(true);
      return;
    }

    onConfirmOutcome({
      patientId: patient.id,
      tipo: outcomeType,
      motivoInterrupcao: outcomeType === 'Interrompido' ? interruptReason : undefined,
      observacao: notes.trim() || undefined,
    });
    onClose();
  }

  const primaryButtonVariant =
    outcomeType === 'Excluir' ? 'destructive' : 'primary';

  const primaryButtonLabel =
    outcomeType === 'Excluir'
      ? confirmDeleteStep
        ? 'Confirmar exclusão permanente'
        : 'Revisar exclusão'
      : outcomeType === 'Concluído'
        ? 'Confirmar alta'
        : outcomeType === 'RetornarFila'
          ? 'Retornar para fila'
          : 'Confirmar desfecho';

  const primaryIcon =
    outcomeType === 'Excluir' ? (
      <Trash size={16} />
    ) : outcomeType === 'RetornarFila' ? (
      <ArrowUUpLeft size={16} />
    ) : (
      <Check size={16} />
    );

  return (
    <Drawer
      open={Boolean(patient)}
      onClose={onClose}
      size="sm"
      title="Registrar desfecho"
      description={
        <div className="flex flex-col gap-1">
          <span className="font-semibold text-text-primary">
            {patient.prontuario} • {patient.nome}
          </span>
          <div className="pt-0.5">
            <PatientStatusBadge status={patient.status} />
          </div>
        </div>
      }
      footer={
        <>
          <Button
            variant="secondary"
            onClick={() => {
              if (confirmDeleteStep && initialOutcome !== 'Excluir') {
                setConfirmDeleteStep(false);
              } else {
                onClose();
              }
            }}
          >
            {confirmDeleteStep && initialOutcome !== 'Excluir' ? 'Voltar' : 'Cancelar'}
          </Button>
          <Button
            variant={primaryButtonVariant}
            leftIcon={primaryIcon}
            onClick={handlePrimaryAction}
          >
            {primaryButtonLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <section className="rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4">
          <dl className="grid gap-2.5 sm:grid-cols-2">
            <DetailField label="Psicólogo" value={patient.psicologo} density="compact" />
            <DetailField
              label="Agenda fixa"
              value={patient.status === 'Ativo' ? patient.diaHorario : '—'}
              density="compact"
              tabular
            />
            <DetailField
              label="Progresso do ciclo"
              value={`${patient.sessoesConcluidas}/${patient.totalSessoes} sessões`}
              density="compact"
              tabular
              fullWidth
            />
          </dl>
        </section>

        {confirmDeleteStep ? (
          <Alert variant="danger" title="Confirmação necessária — Exclusão permanente">
            <p className="mt-1">
              Tem certeza de que deseja excluir permanentemente{' '}
              <strong>
                {patient.nome} ({patient.prontuario})
              </strong>
              ? O prontuário, histórico e vínculo na agenda serão removidos de forma irreversível.
            </p>
          </Alert>
        ) : (
          <>
            <fieldset className="space-y-2.5 border-t border-border-default pt-4">
              <legend className="text-sm font-semibold text-text-primary">
                Tipo de desfecho{' '}
                <span className="text-xs font-normal text-text-muted">(obrigatório)</span>
              </legend>

              <div role="radiogroup" aria-label="Tipo de desfecho" className="space-y-2">
                {options.map((opt) => {
                  const selected = outcomeType === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={cn(
                        'flex cursor-pointer items-start gap-3 rounded-[var(--radius-control)] border px-3.5 py-3 text-sm transition-colors',
                        'focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring',
                        opt.danger
                          ? selected
                            ? 'border-danger-fg bg-danger-bg text-danger-fg'
                            : 'border-danger-border bg-danger-bg/50 text-danger-fg hover:bg-danger-bg'
                          : selected
                            ? 'border-brand-blue-interactive bg-brand-blue-soft/60 text-text-primary'
                            : 'border-border-strong bg-surface-primary text-text-primary hover:bg-surface-secondary',
                      )}
                    >
                      <input
                        type="radio"
                        name={radioName}
                        value={opt.value}
                        checked={selected}
                        onChange={() => {
                          setOutcomeType(opt.value);
                          setOutcomeError(undefined);
                          setReasonError(undefined);
                        }}
                        className="mt-0.5 h-4 w-4 accent-brand-blue-interactive"
                      />
                      <span className="min-w-0">
                        <span className="block font-semibold">{opt.title}</span>
                        <span className="mt-0.5 block text-xs text-text-secondary">
                          {opt.description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>

              {outcomeError && (
                <p role="alert" className="text-xs font-medium text-danger-fg">
                  {outcomeError}
                </p>
              )}
            </fieldset>

            {outcomeType === 'Interrompido' && (
              <Select
                label="Motivo da interrupção"
                required
                placeholder="Selecione o motivo..."
                options={INTERRUPT_REASON_OPTIONS}
                value={interruptReason}
                error={reasonError}
                onChange={(event) => {
                  setInterruptReason(event.target.value);
                  if (reasonError) setReasonError(undefined);
                }}
              />
            )}

            {outcomeType && outcomeType !== 'Excluir' && (
              <Textarea
                label="Observação / justificativa (opcional)"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Registre observações relevantes para a rastreabilidade do desfecho..."
              />
            )}
          </>
        )}
      </div>
    </Drawer>
  );
}
