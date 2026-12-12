import { apiClient } from '../../../shared/api/httpClient';
import type { Weekday } from '../../../shared/types/schedule';
import { downloadBlobFile } from '../../../shared/utils/download';
import type { PatientRegistrationUpdate } from '../../paciente';
import type {
  AvailablePsychologist,
  DismissReason,
  NewQueuePatientInput,
  QueuePatient,
  TriagePriority,
} from '../types/triagem';

export const ROTAS_TRIAGEM = {
  listarFila: '/api/v1/triagem',
  avaliar: (idTriagem: string) => `/api/v1/triagem/${encodeURIComponent(idTriagem)}/avaliacao`,
  vincular: (idTriagem: string) => `/api/v1/triagem/${encodeURIComponent(idTriagem)}/vinculo`,
  desfecho: (idTriagem: string) => `/api/v1/triagem/${encodeURIComponent(idTriagem)}/desfecho`,
  reativar: (idTriagem: string) => `/api/v1/triagem/${encodeURIComponent(idTriagem)}/reativacao`,
  cadastrarPaciente: '/api/v1/pacientes',
  atualizarPaciente: (idPaciente: string) => `/api/v1/pacientes/${encodeURIComponent(idPaciente)}`,
  colaboradoresDisponiveis: '/api/v1/colaboradores?status=ATIVO',
  downloadDocumento: (idArquivo: string) =>
    `/api/v1/documentos/${encodeURIComponent(idArquivo)}/download`,
} as const;

export interface AvaliacaoTriagemPayload {
  prioridade: TriagePriority;
  urgenciaAguda: boolean;
  parecerTriagem: string;
}

export interface VinculoPsicologoPayload {
  idPsicologo: string;
  diaSemana: Weekday;
  hora: string;
  tcleConfirmado: boolean;
}

export interface DesfechoFilaPayload {
  motivo: DismissReason;
  justificativa: string;
}

function extrairLista<T>(resposta: unknown): T[] {
  if (Array.isArray(resposta)) {
    return resposta as T[];
  }
  if (typeof resposta === 'object' && resposta !== null && 'conteudo' in resposta) {
    const conteudo = (resposta as { conteudo?: unknown }).conteudo;
    if (Array.isArray(conteudo)) {
      return conteudo as T[];
    }
  }
  return [];
}

export async function listarFilaTriagemApi(): Promise<QueuePatient[]> {
  const resposta = await apiClient.get<unknown>(ROTAS_TRIAGEM.listarFila);
  return extrairLista<QueuePatient>(resposta);
}

export async function listarPsicologosDisponiveisTriagemApi(): Promise<AvailablePsychologist[]> {
  const resposta = await apiClient.get<unknown>(ROTAS_TRIAGEM.colaboradoresDisponiveis);
  return extrairLista<AvailablePsychologist>(resposta);
}

export async function salvarAvaliacaoTriagemApi(
  idTriagem: string,
  payload: AvaliacaoTriagemPayload,
): Promise<void> {
  await apiClient.patch<unknown>(ROTAS_TRIAGEM.avaliar(idTriagem), payload);
}

export async function atualizarCadastroFilaApi(
  idPaciente: string,
  atualizacoes: PatientRegistrationUpdate,
): Promise<void> {
  await apiClient.put<unknown>(ROTAS_TRIAGEM.atualizarPaciente(idPaciente), atualizacoes);
}

export async function vincularPsicologoFilaApi(
  idTriagem: string,
  payload: VinculoPsicologoPayload,
): Promise<void> {
  await apiClient.post<unknown>(ROTAS_TRIAGEM.vincular(idTriagem), payload);
}

export async function registrarDesfechoFilaApi(
  idTriagem: string,
  payload: DesfechoFilaPayload,
): Promise<void> {
  await apiClient.post<unknown>(ROTAS_TRIAGEM.desfecho(idTriagem), payload);
}

export async function reativarInscricaoFilaApi(idTriagem: string): Promise<void> {
  await apiClient.post<unknown>(ROTAS_TRIAGEM.reativar(idTriagem), {});
}

export async function cadastrarPacienteFilaApi(
  payload: NewQueuePatientInput,
): Promise<QueuePatient | null> {
  const resposta = await apiClient.post<QueuePatient | null>(
    ROTAS_TRIAGEM.cadastrarPaciente,
    payload,
  );
  return resposta ?? null;
}

export async function baixarDocumentoTriagemApi(
  idArquivo: string,
  nomeFallback: string,
): Promise<string> {
  const { blob, filename } = await apiClient.downloadBlob(
    ROTAS_TRIAGEM.downloadDocumento(idArquivo),
  );
  const nomeFinal = filename || nomeFallback || `documento_${idArquivo}.pdf`;
  downloadBlobFile(blob, nomeFinal);
  return nomeFinal;
}
