import type {
  DocumentoCicloVidaItem,
  OpcaoTipoDocumentoUpload,
  StatusDocumento,
  TipoArquivoDocumento,
} from '../../../shared/types/documento';

export interface DocumentoPacienteBase {
  id: string;
  nome: string;
  arquivo: string | null;
  status: 'Pendente' | 'Anexado' | 'Assinado' | 'Aprovado';
  tipoArquivo?: TipoArquivoDocumento;
  statusDocumento?: StatusDocumento;
  enviadoPor?: string;
  enviadoEm?: string;
  aprovadoPor?: string | null;
  aprovadoEm?: string | null;
  tamanhoBytes?: number;
  custom?: boolean;
}

export const OPCOES_UPLOAD_DOCUMENTO_PACIENTE: readonly OpcaoTipoDocumentoUpload[] = [
  {
    valor: 'termo_responsabilidade',
    rotulo: 'Termo de Consentimento Livre e Esclarecido (TCLE)',
    tipoArquivo: 'TCLE',
    statusPadrao: 'ASSINADO',
  },
  {
    valor: 'documento_responsavel_legal',
    rotulo: 'Documento de Identificação do Responsável Legal (RG/CNH/Guarda)',
    tipoArquivo: 'FICHA_CADASTRAL',
    statusPadrao: 'VIGENTE',
  },
  {
    valor: 'documento_identidade',
    rotulo: 'Documento de Identidade com Foto (RG/CNH)',
    tipoArquivo: 'FICHA_CADASTRAL',
    statusPadrao: 'VIGENTE',
  },
  {
    valor: 'comprovante_residencia',
    rotulo: 'Comprovante de Endereço',
    tipoArquivo: 'FICHA_CADASTRAL',
    statusPadrao: 'VIGENTE',
  },
  {
    valor: 'laudo_medico',
    rotulo: 'Laudo Médico',
    tipoArquivo: 'FICHA_CADASTRAL',
    statusPadrao: 'VIGENTE',
  },
  {
    valor: 'encaminhamento_rede',
    rotulo: 'Encaminhamento (CRAS / UBS / Rede Pública)',
    tipoArquivo: 'FICHA_CADASTRAL',
    statusPadrao: 'VIGENTE',
  },
  {
    valor: 'outro',
    rotulo: 'Outro documento',
    tipoArquivo: 'FICHA_CADASTRAL',
    statusPadrao: 'VIGENTE',
  },
];

export function mapearDocumentosPacienteParaCicloVida(
  documentos: readonly DocumentoPacienteBase[],
): DocumentoCicloVidaItem[] {
  return documentos.map((doc) => {
    const ehTcle = doc.id === 'termo_responsabilidade' || doc.tipoArquivo === 'TCLE';
    const tipoArquivo: TipoArquivoDocumento = doc.tipoArquivo ?? (ehTcle ? 'TCLE' : 'FICHA_CADASTRAL');

    const statusDocumento: StatusDocumento =
      doc.statusDocumento ??
      (ehTcle
        ? doc.status === 'Pendente'
          ? 'PENDENTE_ASSINATURA'
          : 'ASSINADO'
        : 'VIGENTE');

    const chaveTipo = OPCOES_UPLOAD_DOCUMENTO_PACIENTE.some((opt) => opt.valor === doc.id)
      ? doc.id
      : ehTcle
        ? 'termo_responsabilidade'
        : 'outro';

    return {
      id: doc.id,
      chaveTipo,
      titulo: doc.nome,
      nomeArquivo: doc.arquivo,
      tipoArquivo,
      statusDocumento,
      validado: doc.status === 'Aprovado',
      enviadoPor: doc.enviadoPor,
      enviadoEm: doc.enviadoEm,
      validadoPor: doc.aprovadoPor,
      validadoEm: doc.aprovadoEm,
      tamanhoBytes: doc.tamanhoBytes,
      permiteRemocao: Boolean(doc.custom),
    };
  });
}
