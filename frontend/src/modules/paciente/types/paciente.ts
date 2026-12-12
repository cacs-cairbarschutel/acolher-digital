import type { StatusDocumento, TipoArquivoDocumento } from '../../../shared/types/documento';
import type { AvailabilitySlot, Weekday } from '../../../shared/types/schedule';

/**
 * Contratos puros do domínio base de Paciente (identidade, dados cadastrais,
 * contatos, situação socioeconômica, queixa inicial, acompanhamento clínico e ciclo).
 * Não depende de nenhum tipo ou regra do módulo `triagem`.
 */

export type PatientModality = 'Online' | 'Presencial';

export type SocialProgramAnswer = 'Sim' | 'Não';

export type PatientCareStatus = 'Ativo' | 'Concluído' | 'Interrompido' | 'Arquivado';

export type PatientStatusFilter = 'Todos' | PatientCareStatus;

export type PatientSortField = 'nome' | 'status' | 'psicologo' | 'diaHorario' | 'ciclo';

export type PatientSortDirection = 'asc' | 'desc';

export type SessionPresence = 'Presente' | 'Falta Justificada' | 'Falta Injustificada';

export type PatientDocumentStatus = 'Pendente' | 'Anexado' | 'Assinado' | 'Aprovado';

export type PatientOutcomeType =
  | 'Concluído'
  | 'Interrompido'
  | 'Desistência'
  | 'Encaminhamento Externo'
  | 'Impossibilidade de Contato'
  | 'RetornarFila'
  | 'Arquivar';

export interface PatientDocument {
  id: string;
  nome: string;
  arquivo: string | null;
  status: PatientDocumentStatus;
  tipoArquivo?: TipoArquivoDocumento;
  statusDocumento?: StatusDocumento;
  enviadoPor?: string;
  enviadoEm?: string;
  aprovadoPor?: string | null;
  aprovadoEm?: string | null;
  tamanhoBytes?: number;
  custom?: boolean;
}

export interface SessionEvolutionPreviousVersion {
  versao: number;
  data: string;
  presenca: SessionPresence;
  autor: string;
  relato: string;
  anamnese?: string;
  retificadoEm: string;
  justificativa: string;
}

export interface SessionEvolutionRecord {
  numero: number;
  data: string;
  presenca: SessionPresence;
  autor: string;
  relato: string;
  anamnese?: string;
  versao?: number;
  overrideSequencia?: boolean;
  justificativaOverride?: string;
  justificativaRetificacao?: string;
  retificadoEm?: string;
  versoesAnteriores?: readonly SessionEvolutionPreviousVersion[];
}

export interface ExtraSessionRequest {
  id: string;
  patientId: string;
  requestedBy: string;
  incremento: number;
  justificativa: string;
  status: 'Aguardando aprovação' | 'Aprovada';
  createdAt: string;
}

export interface PatientPsychologistOption {
  id: string;
  nome: string;
  crp: string;
  abordagem: string;
  modalidades: PatientModality[];
  limite: number;
  disponibilidades: AvailabilitySlot[];
}

export interface ActivePatient extends PatientRegistrationData {
  status: PatientCareStatus;
  psicologo: string;
  diaFixo?: Weekday;
  horaFixa?: string;
  diaHorario: string;
  sessoesConcluidas: number;
  totalSessoes: number;
  faltasConsecutivas: number;
  relatoPendente: boolean;
  tcleAssinado: boolean;
  anamnese?: string;
  historicoSessoes: SessionEvolutionRecord[];
  documentos: PatientDocument[];
  altaData?: string;
  altaRegistradaPor?: string;
  altaObservacao?: string;
  interrupcaoMotivo?: string;
  interrupcaoJustificativa?: string;
  interrupcaoData?: string;
  interrupcaoRegistradaPor?: string;
  arquivadoData?: string;
  arquivadoRegistradoPor?: string;
  arquivadoObservacao?: string;
}

export interface PatientDocumentUploadPayload {
  fileName: string;
  docTypeId: string;
  docLabel: string;
  arquivo?: File;
  tipoArquivo?: TipoArquivoDocumento;
  statusDocumento?: 'ASSINADO' | 'VIGENTE';
}

export interface SaveSessionEvolutionPayload {
  patientId: string;
  numero: number;
  data: string;
  presenca: SessionPresence;
  relato: string;
  anamnese?: string;
  justificativaOverride?: string;
  justificativaRetificacao?: string;
}

export interface ReassignPatientPayload {
  patientId: string;
  psicologo: string;
  dia: Weekday;
  hora: string;
  motivo?: string;
}

export interface RegisterPatientOutcomePayload {
  patientId: string;
  tipo: PatientOutcomeType;
  motivoInterrupcao?: string;
  observacao?: string;
}

export interface ContactPerson {
  nome: string;
  vinculo: string;
  telefone: string;
  cpf?: string;
}

export interface PatientRegistrationData {
  id: string;
  prontuario: string;
  nome: string;
  cpf: string;
  rg?: string;
  dataNascimento: string;
  idade: number;
  sexo?: string;
  estadoCivil?: string;
  escolaridade?: string;
  profissao?: string;
  trabalhandoAtualmente?: string;
  telefone: string;
  email?: string;
  endereco?: string;
  responsavelLegal?: ContactPerson | null;
  contatoEmergencia?: ContactPerson | string | null;
  limitacao?: string;
  participaProgramaSocial: SocialProgramAnswer;
  qualProgramaSocial?: string;
  dataInscricao: string;
  carimboDataHora?: string;
  origem: string;
  motivoTerapia: string;
  maioresQueixas: string;
  acompanhamentoAnterior?: string;
  diagnosticoSaudeMental?: string;
  preferenciaAtendimento: string;
  modalidade: PatientModality;
  acessoInternetOnline?: string;
  observacoesPaciente?: string;
  autorizacaoInscricao?: string;
  disponibilidades: AvailabilitySlot[];
}

export type PatientRegistrationUpdate = Pick<
  PatientRegistrationData,
  | 'nome'
  | 'cpf'
  | 'rg'
  | 'dataNascimento'
  | 'idade'
  | 'sexo'
  | 'estadoCivil'
  | 'escolaridade'
  | 'profissao'
  | 'trabalhandoAtualmente'
  | 'telefone'
  | 'email'
  | 'endereco'
  | 'responsavelLegal'
  | 'contatoEmergencia'
  | 'origem'
  | 'limitacao'
  | 'participaProgramaSocial'
  | 'qualProgramaSocial'
  | 'preferenciaAtendimento'
  | 'modalidade'
  | 'acessoInternetOnline'
  | 'disponibilidades'
> &
  Partial<
    Pick<
      PatientRegistrationData,
      | 'motivoTerapia'
      | 'maioresQueixas'
      | 'acompanhamentoAnterior'
      | 'diagnosticoSaudeMental'
      | 'observacoesPaciente'
    >
  >;
