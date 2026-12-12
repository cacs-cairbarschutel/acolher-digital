import { CaretDown, CaretUp, CaretUpDown, Info } from '@phosphor-icons/react';
import { Badge } from '../../../shared/components/ui/Badge';
import type {
  ActivePatient,
  PatientSortDirection,
  PatientSortField,
} from '../types/paciente';
import { getCycleProgressPercent } from '../utils/pacientes';
import { PatientRowActions } from './PatientRowActions';
import { PatientStatusBadge } from './PatientStatusBadge';

export interface PatientsTableViewProps {
  items: readonly ActivePatient[];
  hasClinicalAccess: boolean;
  canReassign: boolean;
  canManageOutcomes: boolean;
  sortField: PatientSortField;
  sortDirection: PatientSortDirection;
  onSort: (field: PatientSortField) => void;
  onOpenRecord: (patientId: string) => void;
  onReassign: (patientId: string) => void;
  onOpenOutcome: (patientId: string) => void;
  onReactivate: (patientId: string) => void;
  onRequestArchive: (patientId: string) => void;
}

const SORTABLE_COLUMNS: ReadonlyArray<{
  field: PatientSortField;
  label: string;
  tooltip?: string;
}> = [
  { field: 'nome', label: 'Paciente' },
  { field: 'status', label: 'Status' },
  { field: 'psicologo', label: 'Psicólogo' },
  { field: 'diaHorario', label: 'Agenda fixa' },
  {
    field: 'ciclo',
    label: 'Ciclo',
    tooltip:
      'Psicoterapia breve: protocolo padrão de 12 sessões com possibilidade de extensão no prontuário.',
  },
];

function SortIcon({
  field,
  activeField,
  direction,
}: {
  field: PatientSortField;
  activeField: PatientSortField;
  direction: PatientSortDirection;
}) {
  if (field !== activeField) {
    return <CaretUpDown size={14} className="text-text-muted" aria-hidden="true" />;
  }
  return direction === 'asc' ? (
    <CaretUp size={14} className="text-brand-blue-interactive" aria-hidden="true" />
  ) : (
    <CaretDown size={14} className="text-brand-blue-interactive" aria-hidden="true" />
  );
}

/**
 * Tabela desktop (>= md) da tela Pacientes.
 * Mantém a célula Paciente limpa (sem código de prontuário) e exibe alertas clínicos
 * apenas para perfis autorizados ao sigilo clínico (CFP / LGPD).
 */
export function PatientsTableView({
  items,
  hasClinicalAccess,
  canReassign,
  canManageOutcomes,
  sortField,
  sortDirection,
  onSort,
  onOpenRecord,
  onReassign,
  onOpenOutcome,
  onReactivate,
  onRequestArchive,
}: PatientsTableViewProps) {
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-border-default bg-surface-secondary text-xs font-medium text-text-muted select-none">
            {SORTABLE_COLUMNS.map((col) => {
              const ariaSort =
                sortField === col.field
                  ? sortDirection === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : 'none';

              return (
                <th key={col.field} scope="col" aria-sort={ariaSort} className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => onSort(col.field)}
                    title={col.tooltip}
                    className="-ml-1 inline-flex items-center gap-1.5 rounded px-1 py-0.5 font-medium text-text-muted transition-colors hover:text-text-primary"
                  >
                    <span>{col.label}</span>
                    {col.tooltip && <Info size={14} aria-hidden="true" />}
                    <SortIcon field={col.field} activeField={sortField} direction={sortDirection} />
                  </button>
                </th>
              );
            })}
            <th scope="col" className="px-4 py-3 text-right font-medium text-text-muted">
              Ações
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-border-default text-sm">
          {items.map((patient) => {
            const pct = getCycleProgressPercent(patient.sessoesConcluidas, patient.totalSessoes);

            return (
              <tr
                key={patient.id}
                className="transition-colors duration-[140ms] hover:bg-surface-secondary"
              >
                <td className="px-4 py-3">
                  <p className="font-semibold leading-snug text-text-primary">{patient.nome}</p>
                  <p className="mt-0.5 text-xs text-text-muted tabular-nums">
                    {patient.idade} anos • {patient.telefone || 'Sem telefone'}
                  </p>
                  {hasClinicalAccess && patient.status === 'Ativo' && (
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      {patient.faltasConsecutivas >= 2 && (
                        <Badge variant="danger">{patient.faltasConsecutivas} faltas</Badge>
                      )}
                      {patient.relatoPendente && <Badge variant="warning">Relato pendente</Badge>}
                    </div>
                  )}
                </td>

                <td className="whitespace-nowrap px-4 py-3">
                  <PatientStatusBadge status={patient.status} />
                </td>

                <td className="px-4 py-3 text-[13px] font-medium text-text-secondary">
                  {patient.psicologo}
                </td>

                <td className="whitespace-nowrap px-4 py-3">
                  {patient.status === 'Ativo' ? (
                    canReassign ? (
                      <button
                        type="button"
                        onClick={() => onReassign(patient.id)}
                        title="Alterar psicólogo ou horário fixo"
                        className="text-[13px] font-medium text-brand-blue-interactive tabular-nums transition-colors hover:underline"
                      >
                        {patient.diaHorario || '—'}
                      </button>
                    ) : (
                      <span className="text-[13px] font-medium text-text-primary tabular-nums">
                        {patient.diaHorario || '—'}
                      </span>
                    )
                  ) : (
                    <span className="text-[13px] text-text-muted">—</span>
                  )}
                </td>

                <td className="w-36 px-4 py-3">
                  <div className="mb-1.5 flex items-center justify-between whitespace-nowrap text-xs font-semibold text-text-primary tabular-nums">
                    <span>
                      {patient.sessoesConcluidas}/{patient.totalSessoes}
                    </span>
                    <span className="font-medium text-text-muted">{pct}%</span>
                  </div>
                  <div
                    className="h-1.5 w-28 overflow-hidden rounded-full bg-surface-tertiary"
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Progresso do ciclo: ${patient.sessoesConcluidas} de ${patient.totalSessoes} sessões`}
                  >
                    <div
                      className="h-full rounded-full bg-brand-blue-interactive transition-[width] duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </td>

                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <PatientRowActions
                      patient={patient}
                      hasClinicalAccess={hasClinicalAccess}
                      canReassign={canReassign}
                      canManageOutcomes={canManageOutcomes}
                      layout="desktop"
                      onOpenRecord={onOpenRecord}
                      onReassign={onReassign}
                      onOpenOutcome={onOpenOutcome}
                      onReactivate={onReactivate}
                      onRequestArchive={onRequestArchive}
                    />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
