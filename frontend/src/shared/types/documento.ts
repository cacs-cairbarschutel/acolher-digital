/**
 * Contratos canônicos do ciclo de vida documental (`DATA_MODEL.md` / `API_CONTRACTS.md` §8 — DA-002).
 */

export type StatusDocumento = 'PENDENTE_ASSINATURA' | 'ASSINADO' | 'VIGENTE';

export type TipoArquivoDocumento =
  | 'FICHA_CADASTRAL'
  | 'TCLE'
  | 'ANAMNESE_PDF'
  | 'EVOLUCAO_PDF'
  | 'CARTEIRA_CRP'
  | 'TERMO_ADESAO'
  | 'MODELO_TEMPLATE';

export const ROTULO_STATUS_DOCUMENTO: Record<StatusDocumento, string> = {
  PENDENTE_ASSINATURA: 'Aguardando assinatura',
  ASSINADO: 'Assinado',
  VIGENTE: 'Vigente / Anexado',
};

export interface DocumentoCicloVidaItem {
  id: string;
  /** Chave lógica de slot/tipo para pré-seleção no painel de upload (ex.: 'TERMO_ADESAO' ou 'termo_responsabilidade') */
  chaveTipo: string;
  titulo: string;
  nomeArquivo: string | null;
  tipoArquivo: TipoArquivoDocumento;
  statusDocumento: StatusDocumento;
  validado?: boolean;
  enviadoPor?: string;
  enviadoEm?: string;
  validadoPor?: string | null;
  validadoEm?: string | null;
  tamanhoBytes?: number;
  permiteRemocao?: boolean;
}

export interface OpcaoTipoDocumentoUpload {
  valor: string;
  rotulo: string;
  tipoArquivo: TipoArquivoDocumento;
  statusPadrao: 'ASSINADO' | 'VIGENTE';
}

export interface SelecaoUploadDocumentoPdf {
  arquivo: File;
  chaveTipo: string;
  rotuloTipo: string;
  tipoArquivo: TipoArquivoDocumento;
  statusDocumento: 'ASSINADO' | 'VIGENTE';
}

export interface PermissoesGestaoDocumentos {
  podeEnviar: boolean;
  podeBaixar: boolean;
  podeValidar: boolean;
}

export function normalizarStatusDocumento(
  valorBruto: unknown,
  tipoArquivo?: TipoArquivoDocumento,
  validado?: boolean,
): StatusDocumento {
  const normalizado = typeof valorBruto === 'string' ? valorBruto.trim().toUpperCase() : '';
  if (normalizado === 'PENDENTE_ASSINATURA') return 'PENDENTE_ASSINATURA';
  if (normalizado === 'ASSINADO') return 'ASSINADO';
  if (normalizado === 'VIGENTE') return 'VIGENTE';

  if (tipoArquivo === 'TERMO_ADESAO' || tipoArquivo === 'TCLE') {
    return validado ? 'ASSINADO' : 'PENDENTE_ASSINATURA';
  }
  return 'VIGENTE';
}

export function inferirTipoArquivoDocumento(valorBruto: unknown): TipoArquivoDocumento {
  const normalizado = typeof valorBruto === 'string' ? valorBruto.trim().toUpperCase() : '';
  switch (normalizado) {
    case 'TCLE':
    case 'TERMO_RESPONSABILIDADE':
      return 'TCLE';
    case 'TERMO_ADESAO':
      return 'TERMO_ADESAO';
    case 'CARTEIRA_CRP':
      return 'CARTEIRA_CRP';
    case 'ANAMNESE_PDF':
      return 'ANAMNESE_PDF';
    case 'EVOLUCAO_PDF':
      return 'EVOLUCAO_PDF';
    case 'MODELO_TEMPLATE':
      return 'MODELO_TEMPLATE';
    default:
      return 'FICHA_CADASTRAL';
  }
}
