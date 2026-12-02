import { REGISTRATION_DOCUMENT_TYPE_OPTIONS } from '../../../config/cadastros';
import { DocumentsChecklistPanel } from '../../../shared/components/ui/DocumentsChecklistPanel';
import type { DocumentUploadPayload } from '../hooks/useFilaTriagem';
import type { QueuePatient } from '../types/triagem';

export interface TriagemDocumentsTabProps {
  patient: QueuePatient;
  onApproveDocument: (queueId: string, docId: string) => void;
  onRevokeDocumentApproval: (queueId: string, docId: string) => void;
  onUploadDocument: (queueId: string, payload: DocumentUploadPayload) => void;
  onRemoveCustomDocument: (queueId: string, docId: string) => void;
}

/**
 * Aba Documentação do Drawer de Triagem.
 * Reutiliza integralmente o componente compartilhado `DocumentsChecklistPanel`.
 */
export function TriagemDocumentsTab({
  patient,
  onApproveDocument,
  onRevokeDocumentApproval,
  onUploadDocument,
  onRemoveCustomDocument,
}: TriagemDocumentsTabProps) {
  return (
    <DocumentsChecklistPanel
      contextKey={patient.id}
      subtitle="Documentos da inscrição submetidos para conferência"
      uploadTitle="Anexar documento à inscrição"
      emptyMessage="Nenhum documento anexado para esta inscrição até o momento."
      documents={patient.documentos}
      documentTypeOptions={REGISTRATION_DOCUMENT_TYPE_OPTIONS}
      onApprove={(docId) => onApproveDocument(patient.id, docId)}
      onRevokeApproval={(docId) => onRevokeDocumentApproval(patient.id, docId)}
      onUpload={(payload) => onUploadDocument(patient.id, payload)}
      onRemoveCustom={(docId) => onRemoveCustomDocument(patient.id, docId)}
    />
  );
}
