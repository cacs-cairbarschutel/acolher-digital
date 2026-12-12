import type { AvailabilitySlot } from '../../../shared/types/schedule';
import { getDaysWaiting } from '../../../shared/utils/date';
import type { ExcelTableExportSpec } from '../../../shared/utils/excelExport';
import type {
  AvailablePsychologist,
  QueueDocFilter,
  QueueDocumentationState,
  QueueOriginFilter,
  QueuePatient,
  QueuePriorityFilter,
  QueueSortField,
  SortDirection,
  TriagePriority,
} from '../types/triagem';

const PRIORITY_WEIGHTS: Record<TriagePriority, number> = {
  Alta: 3,
  Média: 2,
  Baixa: 1,
};

function getPriorityWeight(item: QueuePatient): number {
  return (PRIORITY_WEIGHTS[item.prioridade] ?? 0) + (item.urgenciaAguda ? 10 : 0);
}

export function getDocumentationState(item: QueuePatient): QueueDocumentationState {
  const allApproved =
    item.documentos.length > 0 && item.documentos.every((doc) => doc.status === 'Aprovado');
  if (allApproved) return 'Completa';
  if (item.tcleAssinado) return 'Em análise';
  return 'Pendente';
}

export function getVolunteerFreeSlots(psychologist: AvailablePsychologist): AvailabilitySlot[] {
  return psychologist.disponibilidades.filter(
    (slot) =>
      !psychologist.horariosOcupados.some(
        (occupied) => occupied.dia === slot.dia && occupied.hora === slot.hora,
      ),
  );
}

export function isVolunteerCompatible(
  psychologist: AvailablePsychologist,
  patient: QueuePatient,
): boolean {
  // RN-13: Pacientes com até 15 anos só podem ser vinculados a psicólogos que atendam presencialmente
  const isMinor = patient.idade <= 15;
  const modalityOk = isMinor
    ? psychologist.modalidades.includes('Presencial')
    : psychologist.modalidades.includes(patient.modalidade);
  if (!modalityOk) return false;
  if (patient.disponibilidades.length === 0) return true;

  const freeSlots = getVolunteerFreeSlots(psychologist);
  return patient.disponibilidades.some((patientSlot) =>
    freeSlots.some(
      (freeSlot) => freeSlot.dia === patientSlot.dia && freeSlot.hora === patientSlot.hora,
    ),
  );
}

export interface QueueFilterCriteria {
  query: string;
  priority: QueuePriorityFilter;
  doc: QueueDocFilter;
  origin: QueueOriginFilter;
  includeClinicalSearch: boolean;
}

export function filterQueueItems(
  items: readonly QueuePatient[],
  criteria: QueueFilterCriteria,
): QueuePatient[] {
  const normalizedQuery = criteria.query.trim().toLowerCase();

  return items.filter((item) => {
    const docState = getDocumentationState(item);
    const origemLower = item.origem.toLowerCase();

    const matchesPriority = criteria.priority === 'todas' || item.prioridade === criteria.priority;

    const matchesDoc =
      criteria.doc === 'todas' ||
      (criteria.doc === 'Docs_Aprovados' && docState === 'Completa') ||
      (criteria.doc === 'Docs_EmAnalise' && docState === 'Em análise') ||
      (criteria.doc === 'TCLE_Pendente' && docState === 'Pendente');

    const matchesOrigin =
      criteria.origin === 'todas' ||
      criteria.origin === 'Desfecho' ||
      (criteria.origin === 'CRAS' && origemLower.includes('cras')) ||
      (criteria.origin === 'Assistente_Social' && origemLower.includes('assistente social')) ||
      (criteria.origin === 'Espontanea' &&
        (origemLower.includes('espontânea') ||
          origemLower.includes('espontanea') ||
          origemLower.includes('portal')));

    const matchesSearch =
      normalizedQuery.length === 0 ||
      item.nome.toLowerCase().includes(normalizedQuery) ||
      item.prontuario.toLowerCase().includes(normalizedQuery) ||
      item.telefone.includes(normalizedQuery) ||
      item.origem.toLowerCase().includes(normalizedQuery) ||
      (item.desfecho?.motivo.toLowerCase().includes(normalizedQuery) ?? false) ||
      (criteria.includeClinicalSearch &&
        (item.motivoTerapia.toLowerCase().includes(normalizedQuery) ||
          item.maioresQueixas.toLowerCase().includes(normalizedQuery)));

    return matchesPriority && matchesDoc && matchesOrigin && matchesSearch;
  });
}

export function sortQueueItems(
  items: readonly QueuePatient[],
  field: QueueSortField,
  direction: SortDirection,
): QueuePatient[] {
  const copy = [...items];

  copy.sort((a, b) => {
    let comparison = 0;

    if (field === 'nome') {
      comparison = a.nome.localeCompare(b.nome, 'pt-BR');
    } else if (field === 'dataInscricao') {
      comparison = getDaysWaiting(a.dataInscricao) - getDaysWaiting(b.dataInscricao);
    } else if (field === 'prioridade') {
      comparison = getPriorityWeight(a) - getPriorityWeight(b);
      if (comparison === 0) {
        comparison = getDaysWaiting(a.dataInscricao) - getDaysWaiting(b.dataInscricao);
      }
    } else if (field === 'tcle') {
      const rank: Record<QueueDocumentationState, number> = {
        Completa: 3,
        'Em análise': 2,
        Pendente: 1,
      };
      comparison = rank[getDocumentationState(a)] - rank[getDocumentationState(b)];
    } else if (field === 'origem') {
      comparison = a.origem.localeCompare(b.origem, 'pt-BR');
    }

    return direction === 'asc' ? comparison : -comparison;
  });

  return copy;
}

/**
 * Gera especificação de planilha Excel (.xlsx) exclusivamente com metadados operacionais da fila
 * (sem parecer clínico / PEP), respeitando o princípio de minimização (DESIGN_v3.md Seção 11.1).
 */
export function buildOperationalQueueExcelSpec(
  items: readonly QueuePatient[],
): ExcelTableExportSpec {
  return {
    sheetName: 'Fila de Triagem',
    columns: [
      { header: 'Prontuário', width: 18 },
      { header: 'Paciente', width: 30 },
      { header: 'Idade', width: 10 },
      { header: 'Data de inscrição', width: 18 },
      { header: 'Prioridade', width: 14 },
      { header: 'Documentação', width: 16 },
      { header: 'Modalidade', width: 14 },
      { header: 'Origem', width: 32 },
      { header: 'Situação / Desfecho', width: 28 },
    ],
    rows: items.map((item) => [
      item.prontuario,
      item.nome,
      item.idade,
      item.dataInscricao,
      item.prioridade,
      getDocumentationState(item),
      item.modalidade,
      item.origem,
      item.desfecho ? item.desfecho.motivo : 'Ativo na fila',
    ]),
  };
}
