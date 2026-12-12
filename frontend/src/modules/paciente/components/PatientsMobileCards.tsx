import { Badge } from '../../../shared/components/ui/Badge';
import type { ActivePatient } from '../types/paciente';
import { getCycleProgressPercent } from '../utils/pacientes';
import { PatientRowActions } from './PatientRowActions';
import { PatientStatusBadge } from './PatientStatusBadge';

export interface PatientsMobileCardsProps {
  items: readonly ActivePatient[];
  isPsychologistScope: boolean;
  hasClinicalAccess: boolean;
  canReassign: boolean;
  canManageOutcomes: boolean;
  onOpenRecord: (patientId: string) => void;
  onReassign: (patientId: string) => void;
  onOpenOutcome: (patientId: string) => void;
  onReactivate: (patientId: string) => void;
  onRequestArchive: (patientId: string) => void;
}

/**
 * Visualização responsiva em cards (< md) para a lista de Pacientes.
 */
export function PatientsMobileCards({
  items,
  isPsychologistScope,
  hasClinicalAccess,
  canReassign,
  canManageOutcomes,
  onOpenRecord,
  onReassign,
  onOpenOutcome,
  onReactivate,
  onRequestArchive,
}: PatientsMobileCardsProps) {
  return (
    <div className="divide-y divide-border-default md:hidden">
      {items.map((patient) => {
        const pct = getCycleProgressPercent(patient.sessoesConcluidas, patient.totalSessoes);

        return (
          <article key={patient.id} className="space-y-3 bg-surface-primary p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold leading-snug text-text-primary">
                  {patient.nome}
                </h2>
                <p className="mt-0.5 text-xs text-text-muted tabular-nums">
                  {patient.idade} anos • {patient.telefone || 'Sem telefone'}
                </p>
                {hasClinicalAccess && patient.status === 'Ativo' && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                    {patient.faltasConsecutivas >= 2 && (
                      <Badge variant="danger">{patient.faltasConsecutivas} faltas</Badge>
                    )}
                    {patient.relatoPendente && <Badge variant="warning">Relato pendente</Badge>}
                  </div>
                )}
              </div>

              <PatientStatusBadge status={patient.status} />
            </div>

            <div className="grid grid-cols-1 gap-2 rounded-[var(--radius-control)] border border-border-default bg-surface-secondary p-3 text-xs">
              {!isPsychologistScope && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-text-muted">Psicólogo</span>
                  <span className="truncate text-right font-medium text-text-primary">
                    {patient.psicologo}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="text-text-muted">Agenda fixa</span>
                {patient.status === 'Ativo' && canReassign ? (
                  <button
                    type="button"
                    onClick={() => onReassign(patient.id)}
                    className="text-right font-medium text-brand-blue-interactive tabular-nums hover:underline"
                  >
                    {patient.diaHorario || '—'}
                  </button>
                ) : (
                  <span className="text-right font-medium text-text-primary tabular-nums">
                    {patient.status === 'Ativo' ? patient.diaHorario || '—' : '—'}
                  </span>
                )}
              </div>

              <div className="space-y-1 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-text-muted">Ciclo</span>
                  <span className="font-semibold text-text-primary tabular-nums">
                    {patient.sessoesConcluidas}/{patient.totalSessoes} sessões ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-tertiary">
                  <div
                    className="h-full rounded-full bg-brand-blue-interactive"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <PatientRowActions
                patient={patient}
                hasClinicalAccess={hasClinicalAccess}
                canReassign={canReassign}
                canManageOutcomes={canManageOutcomes}
                layout="mobile"
                onOpenRecord={onOpenRecord}
                onReassign={onReassign}
                onOpenOutcome={onOpenOutcome}
                onReactivate={onReactivate}
                onRequestArchive={onRequestArchive}
              />
            </div>
          </article>
        );
      })}
    </div>
  );
}
