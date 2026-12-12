import { PainelGestaoDocumentos } from '../../../shared/components/ui/PainelGestaoDocumentos';
import type { SelecaoUploadDocumentoPdf } from '../../../shared/types/documento';
import type { ActivePatient, PatientDocumentUploadPayload } from '../types/paciente';
import {
  OPCOES_UPLOAD_DOCUMENTO_PACIENTE,
  mapearDocumentosPacienteParaCicloVida,
} from '../utils/documentosPaciente';

export interface PatientDocumentsTabProps {
  patient: ActivePatient;
  podeEnviarDocumentos: boolean;
  podeValidarDocumentos: boolean;
  baixandoDocumentoId?: string | null;
  onApproveDocument: (patientId: string, docId: string) => void;
  onRevokeDocumentApproval: (patientId: string, docId: string) => void;
  onUploadDocument: (patientId: string, payload: PatientDocumentUploadPayload) => void;
  onDownloadDocument: (docId: string, fileName: string) => Promise<void> | void;
  onRemoveCustomDocument: (patientId: string, docId: string) => void;
}

/**
 * Aba Documentação do Drawer de Prontuário/Ficha do paciente.
 * Reutiliza integralmente o componente compartilhado `PainelGestaoDocumentos`.
 */
export function PatientDocumentsTab({
  patient,
  podeEnviarDocumentos,
  podeValidarDocumentos,
  baixandoDocumentoId = null,
  onApproveDocument,
  onRevokeDocumentApproval,
  onUploadDocument,
  onDownloadDocument,
  onRemoveCustomDocument,
}: PatientDocumentsTabProps) {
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
      subtitulo="Documentos administrativos e termos vinculados ao paciente (PDF máx. 10 MB)."
      tituloUploadPadrao="Anexar documento ao cadastro do paciente"
      mensagemVazio="Nenhum documento anexado para este paciente até o momento."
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
