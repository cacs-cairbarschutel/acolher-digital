import { WEEKDAY_ORDER } from '../../../config/cadastros';
import type { AvailabilitySlot, Weekday } from '../../../shared/types/schedule';
import { getDaysWaiting } from '../../../shared/utils/date';
import type { ExcelTableExportSpec } from '../../../shared/utils/excelExport';
import type {
  ActivePatient,
  PatientCareStatus,
  PatientPsychologistOption,
  PatientSortDirection,
  PatientSortField,
  PatientStatusFilter,
  SessionEvolutionRecord,
} from '../types/paciente';

export const PRAZO_RETIFICACAO_DIAS = 60;

export interface PatientFilterCriteria {
  query: string;
  status: PatientStatusFilter;
  psychologist: string;
  scopedPsychologistName?: string;
}

const STATUS_WEIGHTS: Record<PatientCareStatus, number> = {
  Ativo: 3,
  Concluído: 2,
  Interrompido: 1,
  Arquivado: 0,
};

/**
 * Conta apenas sessões efetivamente realizadas (`Presente` com relato preenchido — RN-15).
 * Faltas justificadas ou injustificadas nunca avançam o ciclo de 12 atendimentos.
 */
export function contarSessoesRealizadas(
  historico: readonly SessionEvolutionRecord[],
): number {
  return historico.filter(
    (entry) => entry.presenca === 'Presente' && entry.relato.trim().length > 0,
  ).length;
}

/**
 * Verifica trava sequencial (RN-02 / RF-11): sessão N > 1 exige registro prévio da sessão N-1.
 */
export function sessaoBloqueadaPorSequencia(
  numeroSessao: number,
  historico: readonly SessionEvolutionRecord[],
): boolean {
  if (numeroSessao <= 1) return false;
  if (historico.some((entry) => entry.numero === numeroSessao)) return false;
  return !historico.some((entry) => entry.numero === numeroSessao - 1);
}

/**
 * Verifica se uma evolução já salva ainda está dentro da janela de retificação (até 60 dias — RN-08).
 */
export function estaDentroPrazoRetificacao(
  dataSessaoBr: string,
  dataReferencia: Date = new Date(),
  limiteDias: number = PRAZO_RETIFICACAO_DIAS,
): boolean {
  return getDaysWaiting(dataSessaoBr, dataReferencia) <= limiteDias;
}

export function formatFixedScheduleSlot(dia: Weekday, hora: string): string {
  return `${dia} às ${hora}`;
}

export function parseFixedScheduleSlot(patient: ActivePatient): AvailabilitySlot {
  if (patient.diaFixo && patient.horaFixa) {
    return { dia: patient.diaFixo, hora: patient.horaFixa };
  }

  const raw = patient.diaHorario ?? '';
  const foundDay =
    WEEKDAY_ORDER.find((day) => raw.toLowerCase().includes(day.toLowerCase())) ?? 'Segunda';
  const match = /(\d{2})[h:](\d{2})/.exec(raw);
  const foundHour = match ? `${match[1]}:00` : '14:00';
  return { dia: foundDay, hora: foundHour };
}

export function getCycleProgressPercent(completed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((completed / total) * 100));
}

export function getPsychologistOccupiedCount(
  patients: readonly ActivePatient[],
  psychologistName: string,
  ignorePatientId?: string,
): number {
  return patients.filter(
    (item) =>
      item.status === 'Ativo' &&
      item.psicologo === psychologistName &&
      item.id !== ignorePatientId,
  ).length;
}

export function findScheduleConflict(
  patients: readonly ActivePatient[],
  psychologistName: string,
  dia: Weekday,
  hora: string,
  ignorePatientId?: string,
): ActivePatient | null {
  return (
    patients.find((item) => {
      if (item.status !== 'Ativo' || item.id === ignorePatientId) return false;
      if (item.psicologo !== psychologistName) return false;
      const slot = parseFixedScheduleSlot(item);
      return slot.dia === dia && slot.hora === hora;
    }) ?? null
  );
}

export function getPsychologistFreeSlots(
  psychologist: PatientPsychologistOption,
  patients: readonly ActivePatient[],
  ignorePatientId?: string,
): AvailabilitySlot[] {
  return psychologist.disponibilidades.filter(
    (slot) => !findScheduleConflict(patients, psychologist.nome, slot.dia, slot.hora, ignorePatientId),
  );
}

export function filterPatients(
  items: readonly ActivePatient[],
  criteria: PatientFilterCriteria,
): ActivePatient[] {
  const normalizedQuery = criteria.query.trim().toLowerCase();

  return items.filter((patient) => {
    if (criteria.scopedPsychologistName && patient.psicologo !== criteria.scopedPsychologistName) {
      return false;
    }

    const matchesStatus = criteria.status === 'Todos' || patient.status === criteria.status;
    const matchesPsych =
      criteria.psychologist === 'todos' || patient.psicologo === criteria.psychologist;

    const matchesQuery =
      normalizedQuery.length === 0 ||
      patient.nome.toLowerCase().includes(normalizedQuery) ||
      patient.prontuario.toLowerCase().includes(normalizedQuery) ||
      patient.cpf.toLowerCase().includes(normalizedQuery) ||
      patient.telefone.toLowerCase().includes(normalizedQuery) ||
      (patient.email?.toLowerCase().includes(normalizedQuery) ?? false) ||
      patient.psicologo.toLowerCase().includes(normalizedQuery) ||
      patient.diaHorario.toLowerCase().includes(normalizedQuery) ||
      (patient.interrupcaoMotivo?.toLowerCase().includes(normalizedQuery) ?? false);

    return matchesStatus && matchesPsych && matchesQuery;
  });
}

function getScheduleSortKey(patient: ActivePatient): { dayRank: number; minutes: number } | null {
  if (patient.status !== 'Ativo') return null;
  const slot = parseFixedScheduleSlot(patient);
  const dayRank = WEEKDAY_ORDER.indexOf(slot.dia);
  const [hourStr, minStr] = slot.hora.split(':');
  const minutes = Number.parseInt(hourStr ?? '0', 10) * 60 + Number.parseInt(minStr ?? '0', 10);
  return { dayRank: dayRank === -1 ? 99 : dayRank, minutes };
}

export function sortPatients(
  items: readonly ActivePatient[],
  field: PatientSortField,
  direction: PatientSortDirection,
): ActivePatient[] {
  const copy = [...items];

  copy.sort((a, b) => {
    if (field === 'diaHorario') {
      const keyA = getScheduleSortKey(a);
      const keyB = getScheduleSortKey(b);
      if (!keyA && !keyB) return a.nome.localeCompare(b.nome, 'pt-BR');
      if (!keyA) return 1;
      if (!keyB) return -1;
      let cmp = keyA.dayRank - keyB.dayRank;
      if (cmp === 0) cmp = keyA.minutes - keyB.minutes;
      if (cmp === 0) cmp = a.nome.localeCompare(b.nome, 'pt-BR');
      return direction === 'asc' ? cmp : -cmp;
    }

    let comparison = 0;

    if (field === 'nome') {
      comparison = a.nome.localeCompare(b.nome, 'pt-BR');
    } else if (field === 'status') {
      comparison = STATUS_WEIGHTS[a.status] - STATUS_WEIGHTS[b.status];
      if (comparison === 0) comparison = a.nome.localeCompare(b.nome, 'pt-BR');
    } else if (field === 'psicologo') {
      comparison = a.psicologo.localeCompare(b.psicologo, 'pt-BR');
      if (comparison === 0) comparison = a.nome.localeCompare(b.nome, 'pt-BR');
    } else if (field === 'ciclo') {
      const ratioA = a.totalSessoes > 0 ? a.sessoesConcluidas / a.totalSessoes : 0;
      const ratioB = b.totalSessoes > 0 ? b.sessoesConcluidas / b.totalSessoes : 0;
      comparison = ratioA - ratioB;
      if (comparison === 0) comparison = a.sessoesConcluidas - b.sessoesConcluidas;
    }

    return direction === 'asc' ? comparison : -comparison;
  });

  return copy;
}

/**
 * Gera especificação de planilha Excel (.xlsx) exclusivamente com metadados operacionais
 * de pacientes (sem anamnese ou evolução clínica), respeitando o sigilo profissional (CFP / LGPD).
 */
export function buildOperationalPatientsExcelSpec(
  items: readonly ActivePatient[],
): ExcelTableExportSpec {
  return {
    sheetName: 'Pacientes',
    columns: [
      { header: 'Prontuário', width: 18 },
      { header: 'Paciente', width: 30 },
      { header: 'Idade', width: 10 },
      { header: 'Telefone', width: 18 },
      { header: 'Status', width: 15 },
      { header: 'Psicólogo(a)', width: 32 },
      { header: 'Agenda fixa', width: 20 },
      { header: 'Modalidade', width: 14 },
      { header: 'Sessões concluídas', width: 18 },
      { header: 'Total de sessões', width: 16 },
    ],
    rows: items.map((item) => [
      item.prontuario,
      item.nome,
      item.idade,
      item.telefone,
      item.status,
      item.psicologo,
      item.status === 'Ativo' ? item.diaHorario : '—',
      item.modalidade,
      item.sessoesConcluidas,
      item.totalSessoes,
    ]),
  };
}
