import {
  ROTAS_DOCUMENTOS,
  baixarDocumentoPdfAutenticadoApi,
  enviarDocumentoPdfApi,
  validarDocumentoApi,
} from '../../../shared/api/documentosServico';
import { apiClient } from '../../../shared/api/httpClient';
import { normalizarStatusDocumento } from '../../../shared/types/documento';
import type {
  AlteracaoStatusRequisicaoDTO,
  ArquivoColaboradorDTO,
  ColaboradorDTO,
  DiaSemanaDisponibilidade,
  DisponibilidadeHorarioDTO,
  InscricaoVoluntarioRequisicaoDTO,
  ModalidadeHorario,
  RespostaInscricaoVoluntarioDTO,
  TipoDocumentoColaborador,
  UploadDocumentoColaboradorDTO,
} from '../types/colaborador';
import {
  normalizarModalidadeAtendimento,
  normalizarStatusColaborador,
} from '../utils/colaboradores';

export const ROTAS_COLABORADORES = {
  listar: '/api/v1/colaboradores',
  detalhe: (idColaborador: string) => `/api/v1/colaboradores/${encodeURIComponent(idColaborador)}`,
  alterarStatus: (idColaborador: string) =>
    `/api/v1/colaboradores/${encodeURIComponent(idColaborador)}/status`,
  uploadDocumento: ROTAS_DOCUMENTOS.upload,
  validarDocumento: ROTAS_DOCUMENTOS.validar,
  downloadDocumento: ROTAS_DOCUMENTOS.download,
  inscricaoPublicaVoluntario: '/api/v1/publico/inscricoes/voluntarios',
} as const;

const DIAS_VALIDOS = new Set<DiaSemanaDisponibilidade>([
  'SEGUNDA',
  'TERCA',
  'QUARTA',
  'QUINTA',
  'SEXTA',
  'SABADO',
]);

function extrairRegistro(valor: unknown): Record<string, unknown> | null {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) {
    return null;
  }
  return valor as Record<string, unknown>;
}

function extrairTexto(valor: unknown, padrao = ''): string {
  return typeof valor === 'string' ? valor.trim() : padrao;
}

function extrairNumero(valor: unknown, padrao = 0): number {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : padrao;
}

function normalizarDisponibilidade(bruto: unknown, indice: number): DisponibilidadeHorarioDTO | null {
  const reg = extrairRegistro(bruto);
  if (!reg) return null;

  const diaBruto = extrairTexto(reg.diaSemana ?? reg.dia_semana).toUpperCase();
  if (!DIAS_VALIDOS.has(diaBruto as DiaSemanaDisponibilidade)) {
    return null;
  }

  const modalidadeBruta = extrairTexto(reg.modalidade).toUpperCase();
  const modalidade: ModalidadeHorario = modalidadeBruta === 'ONLINE' ? 'ONLINE' : 'PRESENCIAL';

  return {
    id: String(reg.id ?? reg.idDisponibilidade ?? `disp-${indice}`),
    diaSemana: diaBruto as DiaSemanaDisponibilidade,
    horaInicio: extrairTexto(reg.horaInicio ?? reg.hora_inicio, '08:00'),
    horaFim: extrairTexto(reg.horaFim ?? reg.hora_fim, '09:00'),
    modalidade,
    ativo: reg.ativo === undefined ? true : Boolean(reg.ativo),
  };
}

function normalizarDocumento(bruto: unknown, indice: number): ArquivoColaboradorDTO | null {
  const reg = extrairRegistro(bruto);
  if (!reg) return null;

  const tipoBruto = extrairTexto(reg.tipoArquivo ?? reg.tipo_arquivo).toUpperCase();
  const tipoArquivo: TipoDocumentoColaborador =
    tipoBruto === 'TERMO_ADESAO' ? 'TERMO_ADESAO' : 'CARTEIRA_CRP';
  const validado = Boolean(reg.validado);

  return {
    id: String(reg.id ?? reg.idArquivo ?? `doc-${indice}`),
    tituloArquivo: extrairTexto(reg.tituloArquivo ?? reg.titulo_arquivo, 'documento.pdf'),
    tipoArquivo,
    statusDocumento: normalizarStatusDocumento(
      reg.statusDocumento ?? reg.status_documento,
      tipoArquivo,
      validado,
    ),
    dataUpload: extrairTexto(reg.dataUpload ?? reg.data_upload),
    enviadoPor: extrairTexto(reg.enviadoPor) || undefined,
    validado,
    validadoPor: extrairTexto(reg.validadoPor) || null,
    validadoEm: extrairTexto(reg.validadoEm ?? reg.validado_em) || null,
    tamanhoBytes: typeof reg.tamanhoBytes === 'number' ? reg.tamanhoBytes : undefined,
    ativo: reg.ativo === undefined ? true : Boolean(reg.ativo),
  };
}

function normalizarColaboradorDTO(bruto: unknown): ColaboradorDTO | null {
  const reg = extrairRegistro(bruto);
  if (!reg) return null;

  const disponibilidadesBrutas = Array.isArray(reg.disponibilidades)
    ? reg.disponibilidades
    : Array.isArray(reg.horariosDisponiveis)
      ? reg.horariosDisponiveis
      : [];

  const documentosBrutos = Array.isArray(reg.documentos)
    ? reg.documentos
    : Array.isArray(reg.arquivos)
      ? reg.arquivos
      : [];

  const enderecoBruto = extrairRegistro(reg.endereco);

  return {
    id: String(reg.id ?? reg.idColaborador ?? ''),
    dataCadastro: extrairTexto(reg.dataCadastro ?? reg.data_cadastro),
    nomeCompleto: extrairTexto(reg.nomeCompleto ?? reg.nome_completo ?? reg.nome),
    cpf: extrairTexto(reg.cpf),
    rg: extrairTexto(reg.rg) || undefined,
    dataNascimento: extrairTexto(reg.dataNascimento ?? reg.data_nascimento),
    telefone: extrairTexto(reg.telefone),
    email: extrairTexto(reg.email),
    redeSocial: extrairTexto(reg.redeSocial ?? reg.rede_social) || undefined,
    numCrp: extrairTexto(reg.numCrp ?? reg.num_crp ?? reg.crp),
    modalidadeAtendimento: normalizarModalidadeAtendimento(
      reg.modalidadeAtendimento ?? reg.modalidade_atendimento,
    ),
    especialidade: extrairTexto(reg.especialidade),
    publicoAlvoPreferencial: extrairTexto(
      reg.publicoAlvoPreferencial ?? reg.publico_alvo_preferencial,
    ),
    experienciaAnterior:
      extrairTexto(reg.experienciaAnterior ?? reg.experiencia_anterior) || undefined,
    propostaAtendimento:
      extrairTexto(reg.propostaAtendimento ?? reg.proposta_atendimento) || undefined,
    limiteSessoesSemana: extrairNumero(
      reg.limiteSessoesSemana ?? reg.limite_sessoes_semana,
      1,
    ),
    vagasOcupadas: extrairNumero(reg.vagasOcupadas ?? reg.vagas_ocupadas, 0),
    statusColaborador: normalizarStatusColaborador(
      reg.statusColaborador ?? reg.status_colaborador ?? reg.status,
    ),
    ativo: reg.ativo === undefined ? true : Boolean(reg.ativo),
    endereco: enderecoBruto
      ? {
          cep: extrairTexto(enderecoBruto.cep) || undefined,
          logradouro: extrairTexto(enderecoBruto.logradouro) || undefined,
          numero: extrairTexto(enderecoBruto.numero) || undefined,
          complemento: extrairTexto(enderecoBruto.complemento) || undefined,
          bairro: extrairTexto(enderecoBruto.bairro) || undefined,
          cidade: extrairTexto(enderecoBruto.cidade) || undefined,
          estado: extrairTexto(enderecoBruto.estado) || undefined,
        }
      : undefined,
    disponibilidades: disponibilidadesBrutas
      .map((item, idx) => normalizarDisponibilidade(item, idx))
      .filter((item): item is DisponibilidadeHorarioDTO => item !== null),
    documentos: documentosBrutos
      .map((item, idx) => normalizarDocumento(item, idx))
      .filter((item): item is ArquivoColaboradorDTO => item !== null),
  };
}

export async function listarColaboradores(): Promise<ColaboradorDTO[]> {
  const resposta = await apiClient.get<unknown>(ROTAS_COLABORADORES.listar);
  const listaBruta = Array.isArray(resposta)
    ? resposta
    : Array.isArray(extrairRegistro(resposta)?.conteudo)
      ? (extrairRegistro(resposta)?.conteudo as unknown[])
      : [];

  return listaBruta
    .map((item) => normalizarColaboradorDTO(item))
    .filter((item): item is ColaboradorDTO => item !== null && item.id.length > 0);
}

export async function alterarStatusColaboradorApi(
  idColaborador: string,
  requisicao: AlteracaoStatusRequisicaoDTO,
): Promise<ColaboradorDTO | null> {
  const resposta = await apiClient.patch<unknown>(
    ROTAS_COLABORADORES.alterarStatus(idColaborador),
    {
      acao: requisicao.acao,
      motivo: requisicao.motivo?.trim() || undefined,
    },
  );
  return normalizarColaboradorDTO(resposta);
}

/**
 * Envia documento PDF de colaborador (ex.: Carteira CRP como `VIGENTE` ou Termo de Adesão assinado como `ASSINADO`)
 * via `POST /api/v1/documentos/upload` (`API_CONTRACTS.md` §8.2).
 */
export async function enviarDocumentoColaboradorApi(
  idColaborador: string,
  requisicao: UploadDocumentoColaboradorDTO,
): Promise<ArquivoColaboradorDTO | null> {
  const statusDocumento: 'ASSINADO' | 'VIGENTE' =
    requisicao.statusDocumento ??
    (requisicao.tipoArquivo === 'TERMO_ADESAO' ? 'ASSINADO' : 'VIGENTE');

  const salvo = await enviarDocumentoPdfApi({
    arquivo: requisicao.arquivo,
    tituloArquivo: requisicao.arquivo.name,
    tipoArquivo: requisicao.tipoArquivo,
    statusDocumento,
    idColaborador,
  });

  if (!salvo) return null;

  return {
    id: salvo.idArquivo || `arq-${Date.now()}`,
    tituloArquivo: salvo.tituloArquivo,
    tipoArquivo: requisicao.tipoArquivo,
    statusDocumento: salvo.statusDocumento,
    dataUpload: salvo.dataUpload,
    enviadoPor: salvo.enviadoPor,
    validado: salvo.validado,
    validadoPor: salvo.validadoPor,
    validadoEm: salvo.validadoEm,
    tamanhoBytes: salvo.tamanhoBytes,
    ativo: salvo.ativo,
  };
}

export async function alterarValidacaoDocumentoApi(
  _idColaborador: string,
  idArquivo: string,
  validado: boolean,
): Promise<ArquivoColaboradorDTO | null> {
  const atualizado = await validarDocumentoApi(idArquivo, validado);
  if (!atualizado) return null;

  return {
    id: atualizado.idArquivo || idArquivo,
    tituloArquivo: atualizado.tituloArquivo,
    tipoArquivo: atualizado.tipoArquivo === 'TERMO_ADESAO' ? 'TERMO_ADESAO' : 'CARTEIRA_CRP',
    statusDocumento: atualizado.statusDocumento,
    dataUpload: atualizado.dataUpload,
    enviadoPor: atualizado.enviadoPor,
    validado: atualizado.validado,
    validadoPor: atualizado.validadoPor,
    validadoEm: atualizado.validadoEm,
    tamanhoBytes: atualizado.tamanhoBytes,
    ativo: atualizado.ativo,
  };
}

/**
 * Executa download autenticado de documento PDF via streaming da API (`/api/v1/documentos/{id}/download`).
 * Nunca utiliza URLs públicas do Google Drive (`RF-13` / `RNF-04` / `DA-002`).
 */
export async function baixarDocumentoColaboradorApi(
  idArquivo: string,
  nomeFallback: string,
): Promise<string> {
  return baixarDocumentoPdfAutenticadoApi(idArquivo, nomeFallback);
}

/**
 * Submete a inscrição pública de um psicólogo voluntário (`POST /api/v1/publico/inscricoes/voluntarios`).
 * Rota pública: não envia cabeçalho Authorization (`skipAuth: true`).
 */
export async function enviarInscricaoPublicaVoluntario(
  requisicao: InscricaoVoluntarioRequisicaoDTO,
): Promise<RespostaInscricaoVoluntarioDTO> {
  const respostaBruta = await apiClient.post<unknown>(
    ROTAS_COLABORADORES.inscricaoPublicaVoluntario,
    requisicao,
    {
      skipAuth: true,
      skipAuthRefresh: true,
    },
  );

  const registro = extrairRegistro(respostaBruta);
  return {
    protocolo: extrairTexto(registro?.protocolo ?? registro?.id ?? registro?.idColaborador) || undefined,
    mensagem: extrairTexto(registro?.mensagem ?? registro?.message) || undefined,
  };
}
