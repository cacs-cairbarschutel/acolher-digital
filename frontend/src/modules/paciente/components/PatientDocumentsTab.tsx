import { REGISTRATION_DOCUMENT_TYPE_OPTIONS } from '../../../config/cadastros';
import { DocumentsChecklistPanel } from '../../../shared/components/ui/DocumentsChecklistPanel';
import type { ActivePatient, PatientDocumentUploadPayload } from '../types/paciente';

export interface PatientDocumentsTabProps {
  patient: ActivePatient;
  onApproveDocument: (patientId: string, docId: string) => void;
  onRevokeDocumentApproval: (patientId: string, docId: string) => void;
  onUploadDocument: (patientId: string, payload: PatientDocumentUploadPayload) => void;
  onRemoveCustomDocument: (patientId: string, docId: string) => void;
}

/**
 * Aba Documentação do Drawer de Prontuário/Ficha do paciente.
 * Reutiliza integralmente o componente compartilhado `DocumentsChecklistPanel`.
 */
export function PatientDocumentsTab({
  patient,
  onApproveDocument,
  onRevokeDocumentApproval,
  onUploadDocument,
  onRemoveCustomDocument,
}: PatientDocumentsTabProps) {
  return (
    <DocumentsChecklistPanel
      contextKey={patient.id}
      subtitle="Documentos administrativos e termos vinculados ao paciente"
      uploadTitle="Anexar documento ao cadastro"
      emptyMessage="Nenhum documento anexado para este paciente até o momento."
      documents={patient.documentos}
      documentTypeOptions={REGISTRATION_DOCUMENT_TYPE_OPTIONS}
      onApprove={(docId) => onApproveDocument(patient.id, docId)}
      onRevokeApproval={(docId) => onRevokeDocumentApproval(patient.id, docId)}
      onUpload={(payload) => onUploadDocument(patient.id, payload)}
      onRemoveCustom={(docId) => onRemoveCustomDocument(patient.id, docId)}
    />
  );
}
