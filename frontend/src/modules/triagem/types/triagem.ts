import type { StatusDocumento, TipoArquivoDocumento } from '../../../shared/types/documento';
import type { AvailabilitySlot } from '../../../shared/types/schedule';
import type {
  ContactPerson,
  PatientModality,
  PatientRegistrationData,
  SocialProgramAnswer,
} from '../../paciente';

export type TriagePriority = 'Alta' | 'Média' | 'Baixa';

export type QueueDocumentStatus = 'Pendente' | 'Anexado' | 'Assinado' | 'Aprovado';

export type QueueDocumentationState = 'Completa' | 'Em análise' | 'Pendente';

export type QueuePriorityFilter = 'todas' | TriagePriority;

export type QueueDocFilter = 'todas' | 'Docs_Aprovados' | 'Docs_EmAnalise' | 'TCLE_Pendente';

export type QueueOriginFilter =
  | 'todas'
  | 'CRAS'
  | 'Assistente_Social'
  | 'Espontanea'
  | 'Desfecho';

export type QueueSortField = 'nome' | 'dataInscricao' | 'prioridade' | 'tcle' | 'origem';

export type SortDirection = 'asc' | 'desc';

export type DismissReason =
  | 'Desistência do Paciente'
  | 'Encaminhamento Externo (Rede Pública / CAPS / UBS)'
  | 'Impossibilidade de Contato (após tentativas)';

export interface QueueDocument {
  id: string;
  nome: string;
  arquivo: string | null;
  status: QueueDocumentStatus;
  tipoArquivo?: TipoArquivoDocumento;
  statusDocumento?: StatusDocumento;
  enviadoPor?: string;
  enviadoEm?: string;
  aprovadoPor?: string | null;
  aprovadoEm?: string | null;
  tamanhoBytes?: number;
  custom?: boolean;
}

export interface TriageHistoryEntry {
  usuario: string;
  dataHora: string;
  prioridade: TriagePriority;
  urgenciaAguda?: boolean;
  justificativa: string;
}

export interface QueueOutcome {
  motivo: DismissReason;
  parecer: string;
  registradoPor: string;
  registradoEm: string;
}

/**
 * Representação do paciente dentro do processo operacional da Fila de Triagem.
 * Estende os dados cadastrais puros de `paciente` adicionando classificação,
 * conferência documental, parecer de triagem e desfecho.
 */
export interface QueuePatient extends PatientRegistrationData {
  prioridade: TriagePriority;
  /** Sinalização manual exclusiva da Coordenação Técnica para casos de urgência/sofrimento agudo (RN-16) */
  urgenciaAguda?: boolean;
  prioridadeDefinidaPor?: string;
  prioridadeDefinidaEm?: string;
  tcleAssinado: boolean;
  documentos: QueueDocument[];
  /** Parecer técnico/clínico de triagem — restrito a perfis com acesso clínico (LGPD/CFP) */
  parecerTriagem: string;
  triagemRegistradaPor?: string;
  triagemAtualizadaEm?: string;
  triagemHistorico: TriageHistoryEntry[];
  desfecho?: QueueOutcome;
}

export interface AvailablePsychologist {
  id: string;
  nome: string;
  crp: string;
  abordagem: string;
  modalidades: PatientModality[];
  ocupadas: number;
  limite: number;
  disponibilidades: AvailabilitySlot[];
  horariosOcupados: AvailabilitySlot[];
}

export interface NewQueuePatientInput {
  nome: string;
  cpf: string;
  rg?: string;
  dataNascimento: string;
  sexo?: string;
  estadoCivil?: string;
  escolaridade?: string;
  profissao?: string;
  trabalhandoAtualmente?: string;
  telefone: string;
  email?: string;
  endereco?: string;
  responsavelLegal?: ContactPerson | null;
  contatoEmergencia?: ContactPerson | null;
  limitacao?: string;
  participaProgramaSocial: SocialProgramAnswer;
  qualProgramaSocial?: string;
  origem: string;
  prioridade: TriagePriority;
  urgenciaAguda?: boolean;
  motivoTerapia: string;
  maioresQueixas: string;
  acompanhamentoAnterior?: string;
  diagnosticoSaudeMental?: string;
  preferenciaAtendimento: string;
  modalidade: PatientModality;
  acessoInternetOnline?: string;
  observacoesPaciente?: string;
  disponibilidades: AvailabilitySlot[];
}
