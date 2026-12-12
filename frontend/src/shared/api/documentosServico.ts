import { apiClient } from './httpClient';
import {
  inferirTipoArquivoDocumento,
  normalizarStatusDocumento,
  type StatusDocumento,
  type TipoArquivoDocumento,
} from '../types/documento';
import { downloadBlobFile } from '../utils/download';

export const ROTAS_DOCUMENTOS = {
  listar: '/api/v1/documentos',
  upload: '/api/v1/documentos/upload',
  validar: (idArquivo: string) => `/api/v1/documentos/${encodeURIComponent(idArquivo)}/validar`,
  download: (idArquivo: string) => `/api/v1/documentos/${encodeURIComponent(idArquivo)}/download`,
} as const;

export interface RequisicaoUploadDocumentoPdf {
  arquivo: File;
  tituloArquivo: string;
  tipoArquivo: TipoArquivoDocumento;
  statusDocumento: 'ASSINADO' | 'VIGENTE';
  idPaciente?: string;
  idColaborador?: string;
}

export interface ArquivoMetadadosRespostaDTO {
  idArquivo: string;
  tituloArquivo: string;
  tipoArquivo: TipoArquivoDocumento;
  statusDocumento: StatusDocumento;
  validado: boolean;
  dataUpload: string;
  enviadoPor?: string;
  validadoPor?: string | null;
  validadoEm?: string | null;
  tamanhoBytes?: number;
  ativo: boolean;
}

function extrairRegistro(valor: unknown): Record<string, unknown> | null {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) {
    return null;
  }
  return valor as Record<string, unknown>;
}

function extrairTexto(valor: unknown, padrao = ''): string {
  return typeof valor === 'string' ? valor.trim() : padrao;
}

export function normalizarArquivoMetadadosDTO(
  bruto: unknown,
  fallback?: Partial<ArquivoMetadadosRespostaDTO>,
): ArquivoMetadadosRespostaDTO | null {
  const reg = extrairRegistro(bruto);
  if (!reg) return null;

  const tipoArquivo = inferirTipoArquivoDocumento(
    reg.tipoArquivo ?? reg.tipo_arquivo ?? fallback?.tipoArquivo,
  );
  const validado = Boolean(reg.validado);
  const statusDocumento = normalizarStatusDocumento(
    reg.statusDocumento ?? reg.status_documento ?? fallback?.statusDocumento,
    tipoArquivo,
    validado,
  );

  return {
    idArquivo: String(reg.idArquivo ?? reg.id ?? fallback?.idArquivo ?? ''),
    tituloArquivo: extrairTexto(
      reg.tituloArquivo ?? reg.titulo_arquivo,
      fallback?.tituloArquivo ?? 'documento.pdf',
    ),
    tipoArquivo,
    statusDocumento,
    validado,
    dataUpload: extrairTexto(reg.dataUpload ?? reg.data_upload, fallback?.dataUpload ?? ''),
    enviadoPor: extrairTexto(reg.enviadoPor) || fallback?.enviadoPor,
    validadoPor: extrairTexto(reg.validadoPor) || null,
    validadoEm: extrairTexto(reg.validadoEm ?? reg.validado_em) || null,
    tamanhoBytes:
      typeof reg.tamanhoBytes === 'number' ? reg.tamanhoBytes : fallback?.tamanhoBytes,
    ativo: reg.ativo === undefined ? true : Boolean(reg.ativo),
  };
}

/**
 * Envia arquivo PDF (`multipart/form-data`) via `POST /api/v1/documentos/upload` (`API_CONTRACTS.md` §8.2).
 * Utilizado tanto para upload de versões assinadas (`ASSINADO`) quanto para documentos comprobatórios (`VIGENTE`).
 */
export async function enviarDocumentoPdfApi(
  requisicao: RequisicaoUploadDocumentoPdf,
): Promise<ArquivoMetadadosRespostaDTO | null> {
  const dadosFormulario = new FormData();
  dadosFormulario.append('arquivo', requisicao.arquivo);
  dadosFormulario.append('tituloArquivo', requisicao.tituloArquivo);
  dadosFormulario.append('tipoArquivo', requisicao.tipoArquivo);
  dadosFormulario.append('statusDocumento', requisicao.statusDocumento);
  if (requisicao.idPaciente) {
    dadosFormulario.append('idPaciente', requisicao.idPaciente);
  }
  if (requisicao.idColaborador) {
    dadosFormulario.append('idColaborador', requisicao.idColaborador);
  }

  const resposta = await apiClient.post<unknown>(ROTAS_DOCUMENTOS.upload, dadosFormulario);
  return normalizarArquivoMetadadosDTO(resposta, {
    tituloArquivo: requisicao.tituloArquivo,
    tipoArquivo: requisicao.tipoArquivo,
    statusDocumento: requisicao.statusDocumento,
    tamanhoBytes: requisicao.arquivo.size,
  });
}

/**
 * Valida ou reavalia um documento enviado (`PATCH /api/v1/documentos/{idArquivo}/validar` — `API_CONTRACTS.md` §8.3).
 */
export async function validarDocumentoApi(
  idArquivo: string,
  validado = true,
): Promise<ArquivoMetadadosRespostaDTO | null> {
  const resposta = await apiClient.patch<unknown>(ROTAS_DOCUMENTOS.validar(idArquivo), {
    validado,
  });
  return normalizarArquivoMetadadosDTO(resposta, { idArquivo, validado });
}

/**
 * Executa download autenticado via streaming (`GET /api/v1/documentos/{idArquivo}/download`).
 * Envia sempre `Authorization: Bearer ...` e nunca usa URL pública do Google Drive (`DA-002`).
 */
export async function baixarDocumentoPdfAutenticadoApi(
  idArquivo: string,
  nomeFallback: string,
): Promise<string> {
  const { blob, filename } = await apiClient.downloadBlob(ROTAS_DOCUMENTOS.download(idArquivo));
  const nomeFinal = filename || nomeFallback || `documento_${idArquivo}.pdf`;
  downloadBlobFile(blob, nomeFinal);
  return nomeFinal;
}
