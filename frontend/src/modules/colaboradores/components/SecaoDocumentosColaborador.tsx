import { PainelGestaoDocumentos } from '../../../shared/components/ui/PainelGestaoDocumentos';
import type {
  DocumentoCicloVidaItem,
  OpcaoTipoDocumentoUpload,
  SelecaoUploadDocumentoPdf,
} from '../../../shared/types/documento';
import type {
  ArquivoColaboradorDTO,
  PermissoesColaboradorUI,
  TipoDocumentoColaborador,
} from '../types/colaborador';
import { ROTULO_TIPO_DOCUMENTO } from '../utils/colaboradores';

export interface SecaoDocumentosColaboradorProps {
  chaveContexto: string;
  documentos: readonly ArquivoColaboradorDTO[];
  permissoes: PermissoesColaboradorUI;
  enviandoDocumento: boolean;
  baixandoDocumentoId: string | null;
  validandoDocumentoId: string | null;
  aoEnviarDocumento: (
    tipoArquivo: TipoDocumentoColaborador,
    arquivo: File,
    statusDocumento?: 'ASSINADO' | 'VIGENTE',
  ) => Promise<boolean>;
  aoBaixarDocumento: (idArquivo: string, tituloArquivo: string) => Promise<void>;
  aoAlterarValidacao: (idArquivo: string, validado: boolean) => Promise<void>;
}

const TIPOS_OBRIGATORIOS: readonly TipoDocumentoColaborador[] = [
  'CARTEIRA_CRP',
  'TERMO_ADESAO',
];

const OPCOES_UPLOAD_COLABORADOR: readonly OpcaoTipoDocumentoUpload[] = [
  {
    valor: 'CARTEIRA_CRP',
    rotulo: ROTULO_TIPO_DOCUMENTO.CARTEIRA_CRP,
    tipoArquivo: 'CARTEIRA_CRP',
    statusPadrao: 'VIGENTE',
  },
  {
    valor: 'TERMO_ADESAO',
    rotulo: ROTULO_TIPO_DOCUMENTO.TERMO_ADESAO,
    tipoArquivo: 'TERMO_ADESAO',
    statusPadrao: 'ASSINADO',
  },
];

/**
 * Adaptador fino de domínio para a aba Documentos de Psicólogos Voluntários e Meu Perfil.
 * Delega 100% da interface do ciclo de vida documental ao componente compartilhado `PainelGestaoDocumentos`.
 */
export function SecaoDocumentosColaborador({
  chaveContexto,
  documentos,
  permissoes,
  enviandoDocumento,
  baixandoDocumentoId,
  validandoDocumentoId,
  aoEnviarDocumento,
  aoBaixarDocumento,
  aoAlterarValidacao,
}: SecaoDocumentosColaboradorProps) {
  const documentosAtivos = documentos.filter((doc) => doc.ativo);

  const itensCicloVida: DocumentoCicloVidaItem[] = TIPOS_OBRIGATORIOS.map((tipo) => {
    const encontrado = documentosAtivos.find((doc) => doc.tipoArquivo === tipo) ?? null;
    if (!encontrado) {
      return {
        id: `pendente-${tipo}`,
        chaveTipo: tipo,
        titulo: ROTULO_TIPO_DOCUMENTO[tipo],
        nomeArquivo: null,
        tipoArquivo: tipo,
        statusDocumento: tipo === 'TERMO_ADESAO' ? 'PENDENTE_ASSINATURA' : 'VIGENTE',
        validado: false,
      };
    }

    return {
      id: encontrado.id,
      chaveTipo: tipo,
      titulo: ROTULO_TIPO_DOCUMENTO[tipo],
      nomeArquivo: encontrado.tituloArquivo,
      tipoArquivo: encontrado.tipoArquivo,
      statusDocumento: encontrado.statusDocumento,
      validado: encontrado.validado,
      enviadoPor: encontrado.enviadoPor,
      enviadoEm: encontrado.dataUpload,
      validadoPor: encontrado.validadoPor,
      validadoEm: encontrado.validadoEm,
      tamanhoBytes: encontrado.tamanhoBytes,
    };
  });

  async function lidarEnvio(selecao: SelecaoUploadDocumentoPdf): Promise<boolean> {
    const tipoColaborador: TipoDocumentoColaborador =
      selecao.tipoArquivo === 'TERMO_ADESAO' ? 'TERMO_ADESAO' : 'CARTEIRA_CRP';
    return aoEnviarDocumento(tipoColaborador, selecao.arquivo, selecao.statusDocumento);
  }

  return (
    <PainelGestaoDocumentos
      chaveContexto={chaveContexto}
      subtitulo="Documentos obrigatórios em PDF (máx. 10 MB) entregues via download autenticado."
      tituloUploadPadrao="Anexar documento do voluntário"
      mensagemVazio="Nenhum documento cadastrado para este voluntário até o momento."
      documentos={itensCicloVida}
      opcoesTipoUpload={OPCOES_UPLOAD_COLABORADOR}
      permissoes={{
        podeEnviar: permissoes.podeEnviarDocumentos,
        podeBaixar: permissoes.podeBaixarDocumentos,
        podeValidar: permissoes.podeValidarDocumentos,
      }}
      enviandoDocumento={enviandoDocumento}
      baixandoDocumentoId={baixandoDocumentoId}
      validandoDocumentoId={validandoDocumentoId}
      aoEnviarDocumento={lidarEnvio}
      aoBaixarDocumento={aoBaixarDocumento}
      aoAlterarValidacao={aoAlterarValidacao}
    />
  );
}
