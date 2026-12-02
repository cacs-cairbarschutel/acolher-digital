import { Prohibit } from '@phosphor-icons/react';
import { useEffect, useId, useState } from 'react';
import { Alert } from '../../../shared/components/ui/Alert';
import { Button } from '../../../shared/components/ui/Button';
import { Drawer } from '../../../shared/components/ui/Drawer';
import { DetailField } from '../../../shared/components/ui/SectionHeading';
import { Textarea } from '../../../shared/components/ui/Textarea';
import { cn } from '../../../shared/utils/cn';
import type { DismissReason, QueuePatient } from '../types/triagem';
import { PriorityBadge } from './TriageBadges';

export interface DismissQueueDrawerProps {
  patient: QueuePatient | null;
  onClose: () => void;
  onConfirmDismiss: (queueId: string, reason: DismissReason, justification: string) => void;
}

const DISMISS_REASONS: readonly { value: DismissReason; label: string }[] = [
  {
    value: 'Desistência do Paciente',
    label: 'Desistência do paciente',
  },
  {
    value: 'Encaminhamento Externo (Rede Pública / CAPS / UBS)',
    label: 'Encaminhamento externo (Rede Pública / CAPS / UBS)',
  },
  {
    value: 'Impossibilidade de Contato (após tentativas)',
    label: 'Impossibilidade de contato (após tentativas)',
  },
];

/**
 * Drawer de desfecho / saída da fila sem atendimento.
 * Aplica confirmação explícita em duas etapas conforme DESIGN_v3.md Seção 9.3.
 */
export function DismissQueueDrawer({
  patient,
  onClose,
  onConfirmDismiss,
}: DismissQueueDrawerProps) {
  const [reason, setReason] = useState<DismissReason | ''>('');
  const [justification, setJustification] = useState('');
  const [reasonError, setReasonError] = useState<string | undefined>(undefined);
  const [justificationError, setJustificationError] = useState<string | undefined>(undefined);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);

  const radioName = useId();

  useEffect(() => {
    if (!patient) return;
    setReason('');
    setJustification('');
    setReasonError(undefined);
    setJustificationError(undefined);
    setAwaitingConfirmation(false);
  }, [patient]);

  if (!patient) {
    return null;
  }

  function handleRequestConfirmation() {
    let hasError = false;

    if (!reason) {
      setReasonError('Selecione um motivo para o desfecho antes de continuar.');
      hasError = true;
    }

    if (!justification.trim()) {
      setJustificationError(
        'Preencha a observação final obrigatória para manter a rastreabilidade do desfecho.',
      );
      hasError = true;
    }

    if (hasError) return;

    setReasonError(undefined);
    setJustificationError(undefined);
    setAwaitingConfirmation(true);
  }

  function handleFinalConfirm() {
    if (!patient || !reason) return;
    onConfirmDismiss(patient.id, reason, justification.trim());
    onClose();
  }

  return (
    <Drawer
      open={Boolean(patient)}
      onClose={onClose}
      size="sm"
      title="Registrar desfecho"
      description={`${patient.prontuario} • ${patient.nome}`}
      footer={
        awaitingConfirmation ? (
          <>
            <Button variant="secondary" onClick={() => setAwaitingConfirmation(false)}>
              Revisar dados
            </Button>
            <Button
              variant="destructive"
              leftIcon={<Prohibit size={18} />}
              onClick={handleFinalConfirm}
            >
              Confirmar saída da fila
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              leftIcon={<Prohibit size={18} />}
              onClick={handleRequestConfirmation}
            >
              Registrar desfecho
            </Button>
          </>
        )
      }
    >
      <div className="space-y-5">
        <section className="space-y-3 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-text-muted">Prioridade atual</span>
            <PriorityBadge priority={patient.prioridade} />
          </div>
          <dl className="grid gap-2.5 sm:grid-cols-2">
            <DetailField
              label="Data de inscrição"
              value={patient.dataInscricao}
              density="compact"
              tabular
            />
            <DetailField label="Origem" value={patient.origem} density="compact" />
          </dl>
        </section>

        {awaitingConfirmation ? (
          <Alert variant="danger" title="Confirmação necessária — Saída da fila ativa">
            <p className="mt-1">
              O registro de <strong>{patient.nome}</strong> será removido da fila ativa pelo motivo{' '}
              <strong>"{reason}"</strong> e arquivado sob o filtro{' '}
              <strong>Saída da fila (Desfecho)</strong>.
            </p>
            <p className="mt-2 text-xs">
              Observação registrada: <em>{justification.trim()}</em>
            </p>
          </Alert>
        ) : (
          <>
            <fieldset className="space-y-2.5 border-t border-border-default pt-4">
              <legend className="text-sm font-semibold text-text-primary">
                Motivo do desfecho{' '}
                <span className="text-xs font-normal text-text-muted">(obrigatório)</span>
              </legend>

              <div role="radiogroup" aria-label="Motivo do desfecho" className="space-y-2">
                {DISMISS_REASONS.map((option) => {
                  const selected = reason === option.value;
                  return (
                    <label
                      key={option.value}
                      className={cn(
                        'flex cursor-pointer items-center gap-3 rounded-[var(--radius-control)] border px-3.5 py-3 text-sm transition-colors',
                        'focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring',
                        selected
                          ? 'border-brand-blue-interactive bg-brand-blue-soft/60 font-semibold text-text-primary'
                          : 'border-border-strong bg-surface-primary font-medium text-text-primary hover:bg-surface-tertiary',
                      )}
                    >
                      <input
                        type="radio"
                        name={radioName}
                        value={option.value}
                        checked={selected}
                        onChange={() => {
                          setReason(option.value);
                          if (reasonError) setReasonError(undefined);
                        }}
                        className="h-4 w-4 accent-brand-blue-interactive"
                      />
                      <span>{option.label}</span>
                    </label>
                  );
                })}
              </div>

              {reasonError && (
                <p role="alert" className="text-xs font-medium text-danger-fg">
                  {reasonError}
                </p>
              )}
            </fieldset>

            <section className="space-y-3 border-t border-border-default pt-4">
              <Textarea
                label="Observação final"
                required
                rows={4}
                value={justification}
                error={justificationError}
                onChange={(event) => {
                  setJustification(event.target.value);
                  if (justificationError) setJustificationError(undefined);
                }}
                placeholder="Descreva objetivamente os contatos realizados ou o encaminhamento efetuado..."
              />

              <Alert variant="warning">
                Esta ação removerá o paciente da fila ativa e manterá o desfecho acessível para
                auditoria e eventual reativação.
              </Alert>
            </section>
          </>
        )}
      </div>
    </Drawer>
  );
}
