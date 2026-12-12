import {
  ClipboardText,
  DownloadSimple,
  FolderOpen,
  IdentificationCard,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Badge } from '../../../shared/components/ui/Badge';
import { Button } from '../../../shared/components/ui/Button';
import { Drawer } from '../../../shared/components/ui/Drawer';
import { Tabs } from '../../../shared/components/ui/Tabs';
import { formatWaitLabel, getDaysWaiting } from '../../../shared/utils/date';
import { exportDocumentToPdf } from '../../../shared/utils/pdfExport';
import {
  buildPatientRegistrationPdfSpec,
  PatientRegistrationDetails,
  type PatientRegistrationUpdate,
} from '../../paciente';
import type { DocumentUploadPayload } from '../hooks/useFilaTriagem';
import type { QueuePatient, TriagePriority } from '../types/triagem';
import { PriorityBadge } from './TriageBadges';
import { TriagemAssessmentTab } from './TriagemAssessmentTab';
import { TriagemDocumentsTab } from './TriagemDocumentsTab';

export type TriagemDrawerTab = 'dados' | 'documentos' | 'triagem';

export interface TriagemInspectionDrawerProps {
  patient: QueuePatient | null;
  initialTab?: TriagemDrawerTab;
  hasClinicalAccess: boolean;
  canEditClinicalTriage: boolean;
  canManageDocuments?: boolean;
  downloadingDocumentId?: string | null;
  onClose: () => void;
  onSaveTriage: (
    queueId: string,
    priority: TriagePriority,
    notes: string,
    urgenciaAguda: boolean,
  ) => void;
  onSaveRegistration: (queueId: string, updates: PatientRegistrationUpdate) => void;
  onApproveDocument: (queueId: string, docId: string) => void;
  onRevokeDocumentApproval: (queueId: string, docId: string) => void;
  onUploadDocument: (queueId: string, payload: DocumentUploadPayload) => void;
  onDownloadDocument: (docId: string, fileName: string) => Promise<void> | void;
  onRemoveCustomDocument: (queueId: string, docId: string) => void;
  onNotifyDownload?: (title: string, message: string) => void;
}

/**
 * Compositor do Drawer de Triagem em 3 abas (Dados cadastrais, Documentação e Parecer).
 */
export function TriagemInspectionDrawer({
  patient,
  initialTab = 'triagem',
  hasClinicalAccess,
  canEditClinicalTriage,
  canManageDocuments = true,
  downloadingDocumentId = null,
  onClose,
  onSaveTriage,
  onSaveRegistration,
  onApproveDocument,
  onRevokeDocumentApproval,
  onUploadDocument,
  onDownloadDocument,
  onRemoveCustomDocument,
  onNotifyDownload,
}: TriagemInspectionDrawerProps) {
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [priority, setPriority] = useState<TriagePriority>('Média');
  const [urgenciaAguda, setUrgenciaAguda] = useState(false);
  const [notes, setNotes] = useState('');
  const [notesError, setNotesError] = useState<string | undefined>(undefined);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [isEditingRegistration, setIsEditingRegistration] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  useEffect(() => {
    if (!patient) return;
    setActiveTab(hasClinicalAccess ? initialTab : initialTab === 'triagem' ? 'dados' : initialTab);
    setPriority(patient.prioridade);
    setUrgenciaAguda(Boolean(patient.urgenciaAguda));
    setNotes(patient.parecerTriagem);
    setNotesError(undefined);
    setConfirmDiscardOpen(false);
    setIsEditingRegistration(false);
  }, [patient, initialTab, hasClinicalAccess]);

  if (!patient) {
    return null;
  }

  const isTriageDirty =
    canEditClinicalTriage &&
    hasClinicalAccess &&
    (priority !== patient.prioridade ||
      urgenciaAguda !== Boolean(patient.urgenciaAguda) ||
      notes.trim() !== patient.parecerTriagem.trim());

  const isDirty = isTriageDirty || isEditingRegistration;
  const waitText = formatWaitLabel(getDaysWaiting(patient.dataInscricao));

  function handleRequestClose() {
    if (isDirty) {
      setConfirmDiscardOpen(true);
      return;
    }
    onClose();
  }

  function handleSave() {
    if (!patient || !canEditClinicalTriage || !hasClinicalAccess) return;

    const trimmed = notes.trim();
    if (!trimmed) {
      setActiveTab('triagem');
      setNotesError(
        'Preencha o parecer clínico e a justificativa técnica antes de salvar a classificação.',
      );
      return;
    }

    setNotesError(undefined);
    setConfirmDiscardOpen(false);
    onSaveTriage(patient.id, priority, trimmed, urgenciaAguda);
    onClose();
  }

  async function handleDownloadSheet() {
    if (!patient) return;
    setIsDownloadingPdf(true);
    try {
      const spec = buildPatientRegistrationPdfSpec(patient, {
        includeClinical: hasClinicalAccess,
        extraHeaderSummary: [
          { label: 'Prioridade na fila', value: priority },
          ...(hasClinicalAccess && patient.parecerTriagem
            ? [{ label: 'Parecer de triagem', value: patient.parecerTriagem }]
            : []),
        ],
      });
      await exportDocumentToPdf(spec, `Ficha_${patient.prontuario}.pdf`);
      onNotifyDownload?.(
        'Ficha em PDF gerada',
        `O arquivo Ficha_${patient.prontuario}.pdf (${patient.nome}) foi baixado com sucesso.`,
      );
    } finally {
      setIsDownloadingPdf(false);
    }
  }

  return (
    <Drawer
      open={Boolean(patient)}
      onClose={handleRequestClose}
      closeOnEsc={!isDirty}
      closeOnBackdropClick={!isDirty}
      size="lg"
      title={`${patient.prontuario} • ${patient.nome}`}
      description={
        <div className="flex flex-col gap-1 tabular-nums">
          <span>
            Inscrição: {patient.dataInscricao} ({waitText})
          </span>
          <span>Origem: {patient.origem}</span>
          <div className="pt-1">
            {patient.desfecho ? (
              <Badge variant="neutral">Desfecho registrado</Badge>
            ) : (
              <PriorityBadge priority={priority} urgenciaAguda={urgenciaAguda} />
            )}
          </div>
        </div>
      }
      footer={
        confirmDiscardOpen ? (
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-medium text-warning-fg">
              Existem alterações não salvas na ficha de triagem. Deseja descartá-las?
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setConfirmDiscardOpen(false)}>
                Continuar editando
              </Button>
              <Button variant="destructive" size="sm" onClick={onClose}>
                Descartar alterações
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<DownloadSimple size={16} />}
                loading={isDownloadingPdf}
                onClick={() => void handleDownloadSheet()}
              >
                Baixar ficha
              </Button>
              {isDirty && <Badge variant="warning">Alterações não salvas</Badge>}
            </div>

            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={handleRequestClose}>
                Fechar
              </Button>
              {canEditClinicalTriage && hasClinicalAccess && !patient.desfecho && (
                <Button variant="primary" onClick={handleSave}>
                  Salvar triagem
                </Button>
              )}
            </div>
          </div>
        )
      }
    >
      <Tabs
        ariaLabel="Seções da ficha de triagem"
        value={activeTab}
        onChange={setActiveTab}
        items={[
          {
            id: 'dados',
            label: 'Dados cadastrais',
            icon: <IdentificationCard size={16} />,
            content: (
              <PatientRegistrationDetails
                patient={patient}
                hasClinicalAccess={hasClinicalAccess}
                canEdit={!patient.desfecho}
                onSaveRegistration={onSaveRegistration}
                onEditingChange={setIsEditingRegistration}
              />
            ),
          },
          {
            id: 'documentos',
            label: 'Documentação',
            icon: <FolderOpen size={16} />,
            content: (
              <TriagemDocumentsTab
                patient={patient}
                podeEnviarDocumentos={canManageDocuments && !patient.desfecho}
                podeValidarDocumentos={canManageDocuments && !patient.desfecho}
                baixandoDocumentoId={downloadingDocumentId}
                onApproveDocument={onApproveDocument}
                onRevokeDocumentApproval={onRevokeDocumentApproval}
                onUploadDocument={onUploadDocument}
                onDownloadDocument={onDownloadDocument}
                onRemoveCustomDocument={onRemoveCustomDocument}
              />
            ),
          },
          {
            id: 'triagem',
            label: 'Parecer de triagem',
            icon: <ClipboardText size={16} />,
            content: (
              <TriagemAssessmentTab
                patient={patient}
                hasClinicalAccess={hasClinicalAccess}
                canEditClinicalTriage={canEditClinicalTriage}
                priority={priority}
                urgenciaAguda={urgenciaAguda}
                notes={notes}
                notesError={notesError}
                onPriorityChange={setPriority}
                onUrgenciaAgudaChange={setUrgenciaAguda}
                onNotesChange={(next) => {
                  setNotes(next);
                  if (notesError) setNotesError(undefined);
                }}
              />
            ),
          },
        ]}
      />
    </Drawer>
  );
}
