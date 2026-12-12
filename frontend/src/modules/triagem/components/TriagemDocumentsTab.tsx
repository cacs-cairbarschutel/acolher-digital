import { PainelGestaoDocumentos } from '../../../shared/components/ui/PainelGestaoDocumentos';
import type { SelecaoUploadDocumentoPdf } from '../../../shared/types/documento';
import {
  OPCOES_UPLOAD_DOCUMENTO_PACIENTE,
  mapearDocumentosPacienteParaCicloVida,
} from '../../paciente';
import type { DocumentUploadPayload } from '../hooks/useFilaTriagem';
import type { QueuePatient } from '../types/triagem';

export interface TriagemDocumentsTabProps {
  patient: QueuePatient;
  podeEnviarDocumentos: boolean;
  podeValidarDocumentos: boolean;
  baixandoDocumentoId?: string | null;
  onApproveDocument: (queueId: string, docId: string) => void;
  onRevokeDocumentApproval: (queueId: string, docId: string) => void;
  onUploadDocument: (queueId: string, payload: DocumentUploadPayload) => void;
  onDownloadDocument: (docId: string, fileName: string) => Promise<void> | void;
  onRemoveCustomDocument: (queueId: string, docId: string) => void;
}

/**
 * Aba Documentação do Drawer de Triagem.
 * Reutiliza integralmente o componente compartilhado `PainelGestaoDocumentos`.
 */
export function TriagemDocumentsTab({
  patient,
  podeEnviarDocumentos,
  podeValidarDocumentos,
  baixandoDocumentoId = null,
  onApproveDocument,
  onRevokeDocumentApproval,
  onUploadDocument,
  onDownloadDocument,
  onRemoveCustomDocument,
}: TriagemDocumentsTabProps) {
  const documentos = mapearDocumentosPacienteParaCicloVida(patient.documentos);

  function lidarEnvio(selecao: SelecaoUploadDocumentoPdf) {
    onUploadDocument(patient.id, {
      fileName: selecao.arquivo.name,
      docTypeId: selecao.chaveTipo,
      docLabel: selecao.rotuloTipo,
      arquivo: selecao.arquivo,
      tipoArquivo: selecao.tipoArquivo,
      statusDocumento: selecao.statusDocumento,
    });
  }

  function lidarAlteracaoValidacao(docId: string, validado: boolean) {
    if (validado) {
      onApproveDocument(patient.id, docId);
    } else {
      onRevokeDocumentApproval(patient.id, docId);
    }
  }

  return (
    <PainelGestaoDocumentos
      chaveContexto={patient.id}
      subtitulo="Documentos da inscrição submetidos para conferência e assinatura (PDF máx. 10 MB)."
      tituloUploadPadrao="Anexar documento à inscrição"
      mensagemVazio="Nenhum documento anexado para esta inscrição até o momento."
      documentos={documentos}
      opcoesTipoUpload={OPCOES_UPLOAD_DOCUMENTO_PACIENTE}
      permissoes={{
        podeEnviar: podeEnviarDocumentos,
        podeBaixar: true,
        podeValidar: podeValidarDocumentos,
      }}
      baixandoDocumentoId={baixandoDocumentoId}
      aoEnviarDocumento={lidarEnvio}
      aoBaixarDocumento={onDownloadDocument}
      aoAlterarValidacao={lidarAlteracaoValidacao}
      aoRemoverDocumento={(docId) => onRemoveCustomDocument(patient.id, docId)}
    />
  );
}
