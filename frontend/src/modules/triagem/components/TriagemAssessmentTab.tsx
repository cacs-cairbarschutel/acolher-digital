import { Alert } from '../../../shared/components/ui/Alert';
import { ClinicalPrivacyAlert } from '../../../shared/components/ui/ClinicalPrivacyAlert';
import { DetailField } from '../../../shared/components/ui/SectionHeading';
import { Select } from '../../../shared/components/ui/Select';
import { Textarea } from '../../../shared/components/ui/Textarea';
import { groupAvailabilityByWeekday } from '../../../shared/utils/schedule';
import { TRIAGE_PRIORITY_OPTIONS } from '../config/triagemOptions';
import type { QueuePatient, TriagePriority } from '../types/triagem';

export interface TriagemAssessmentTabProps {
  patient: QueuePatient;
  hasClinicalAccess: boolean;
  canEditClinicalTriage: boolean;
  priority: TriagePriority;
  notes: string;
  notesError?: string;
  onPriorityChange: (next: TriagePriority) => void;
  onNotesChange: (next: string) => void;
}

/**
 * Aba Parecer de Triagem do Drawer de Triagem.
 */
export function TriagemAssessmentTab({
  patient,
  hasClinicalAccess,
  canEditClinicalTriage,
  priority,
  notes,
  notesError,
  onPriorityChange,
  onNotesChange,
}: TriagemAssessmentTabProps) {
  const groupedAvailability = groupAvailabilityByWeekday(patient.disponibilidades);

  return (
    <div className="space-y-4">
      {patient.desfecho && (
        <Alert variant="danger" title="Desfecho registrado">
          <p className="font-medium">{patient.desfecho.motivo}</p>
          <p className="mt-1">{patient.desfecho.parecer}</p>
          <p className="mt-1 text-xs tabular-nums">
            Registrado por {patient.desfecho.registradoPor} em {patient.desfecho.registradoEm}
          </p>
        </Alert>
      )}

      {!hasClinicalAccess ? (
        <ClinicalPrivacyAlert>
          O conteúdo clínico da triagem inicial (queixas, histórico e parecer técnico) é restrito
          aos perfis autorizados. Utilize as abas <strong>Dados cadastrais</strong> e{' '}
          <strong>Documentação</strong> para conferência operacional.
        </ClinicalPrivacyAlert>
      ) : (
        <>
          <section className="space-y-3 rounded-[var(--radius-card)] border border-info-border bg-info-bg/60 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-info-fg">
              Queixa principal e contexto da inscrição
            </h3>
            <dl className="space-y-2.5">
              <DetailField label="Motivo" value={patient.motivoTerapia} />
              <DetailField
                label="Queixas"
                value={patient.maioresQueixas}
                valueClassName="font-normal text-text-secondary"
              />
              <DetailField
                label="Modalidade e disponibilidade"
                tabular
                value={
                  <div className="space-y-1">
                    <p>{patient.modalidade}</p>
                    {groupedAvailability.length > 0 && (
                      <div className="space-y-0.5 text-xs font-normal text-text-secondary">
                        {groupedAvailability.map((group) => (
                          <p key={group.dia}>
                            {group.diaLabel} às {group.horarios.join(', ')}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                }
              />
            </dl>
          </section>

          <div className="space-y-4 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4">
            <Select
              label="Nível de prioridade na fila"
              required
              disabled={!canEditClinicalTriage || Boolean(patient.desfecho)}
              options={TRIAGE_PRIORITY_OPTIONS}
              value={priority}
              onChange={(event) => onPriorityChange(event.target.value as TriagePriority)}
            />

            <Textarea
              label="Parecer clínico e justificativa da prioridade"
              required
              rows={5}
              disabled={!canEditClinicalTriage || Boolean(patient.desfecho)}
              value={notes}
              error={notesError}
              helperText={
                patient.triagemRegistradaPor
                  ? `Última atualização por ${patient.triagemRegistradaPor}${patient.triagemAtualizadaEm ? ` em ${patient.triagemAtualizadaEm}` : ''}.`
                  : 'Nenhum parecer salvo anteriormente.'
              }
              onChange={(event) => onNotesChange(event.target.value)}
              placeholder="Descreva a justificativa técnica para a classificação de prioridade e o parecer inicial para encaminhamento..."
            />
          </div>
        </>
      )}
    </div>
  );
}
