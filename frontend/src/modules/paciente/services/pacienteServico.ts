import { apiClient } from '../../../shared/api/httpClient';
import { downloadBlobFile } from '../../../shared/utils/download';
import type {
  ActivePatient,
  PatientPsychologistOption,
  PatientRegistrationUpdate,
  ReassignPatientPayload,
  RegisterPatientOutcomePayload,
  SaveSessionEvolutionPayload,
} from '../types/paciente';

export const ROTAS_PACIENTES = {
  listar: '/api/v1/pacientes',
  detalhe: (idPaciente: string) => `/api/v1/pacientes/${encodeURIComponent(idPaciente)}`,
  remanejar: (idPaciente: string) =>
    `/api/v1/pacientes/${encodeURIComponent(idPaciente)}/remanejamento`,
  desfecho: (idPaciente: string) => `/api/v1/pacientes/${encodeURIComponent(idPaciente)}/desfecho`,
  reativar: (idPaciente: string) => `/api/v1/pacientes/${encodeURIComponent(idPaciente)}/reativacao`,
  evolucoes: '/api/v1/evolucoes-sessao',
  sessaoExtra: (idPaciente: string) =>
    `/api/v1/pacientes/${encodeURIComponent(idPaciente)}/ciclo/sessao-extra`,
  colaboradoresAtivos: '/api/v1/colaboradores?status=ATIVO',
  downloadDocumento: (idArquivo: string) =>
    `/api/v1/documentos/${encodeURIComponent(idArquivo)}/download`,
} as const;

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

export async function listarPacientesAtivosApi(): Promise<ActivePatient[]> {
  const resposta = await apiClient.get<unknown>(ROTAS_PACIENTES.listar);
  return extrairLista<ActivePatient>(resposta);
}

export async function listarPsicologosOpcoesApi(): Promise<PatientPsychologistOption[]> {
  const resposta = await apiClient.get<unknown>(ROTAS_PACIENTES.colaboradoresAtivos);
  return extrairLista<PatientPsychologistOption>(resposta);
}

export async function atualizarCadastroPacienteApi(
  idPaciente: string,
  atualizacoes: PatientRegistrationUpdate,
): Promise<void> {
  await apiClient.put<unknown>(ROTAS_PACIENTES.detalhe(idPaciente), atualizacoes);
}

export async function registrarEvolucaoSessaoApi(
  payload: SaveSessionEvolutionPayload,
): Promise<void> {
  await apiClient.post<unknown>(ROTAS_PACIENTES.evolucoes, payload);
}

export async function registrarSessaoExtraApi(
  idPaciente: string,
  justificativa?: string,
): Promise<void> {
  await apiClient.post<unknown>(ROTAS_PACIENTES.sessaoExtra(idPaciente), {
    incremento: 1,
    justificativa: justificativa?.trim() || undefined,
  });
}

export async function remanejarPacienteApi(payload: ReassignPatientPayload): Promise<void> {
  await apiClient.patch<unknown>(ROTAS_PACIENTES.remanejar(payload.patientId), payload);
}

export async function registrarDesfechoPacienteApi(
  payload: RegisterPatientOutcomePayload,
): Promise<void> {
  await apiClient.post<unknown>(ROTAS_PACIENTES.desfecho(payload.patientId), payload);
}

export async function reativarPacienteApi(idPaciente: string): Promise<void> {
  await apiClient.post<unknown>(ROTAS_PACIENTES.reativar(idPaciente), {});
}

export async function baixarDocumentoPacienteApi(
  idArquivo: string,
  nomeFallback: string,
): Promise<string> {
  const { blob, filename } = await apiClient.downloadBlob(
    ROTAS_PACIENTES.downloadDocumento(idArquivo),
  );
  const nomeFinal = filename || nomeFallback || `documento_${idArquivo}.pdf`;
  downloadBlobFile(blob, nomeFinal);
  return nomeFinal;
}
