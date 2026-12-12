import {
  ClipboardText,
  DownloadSimple,
  FileText,
  FolderOpen,
  IdentificationCard,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Badge } from '../../../shared/components/ui/Badge';
import { Button } from '../../../shared/components/ui/Button';
import { Drawer } from '../../../shared/components/ui/Drawer';
import { Tabs, type TabItem } from '../../../shared/components/ui/Tabs';
import { exportDocumentToPdf } from '../../../shared/utils/pdfExport';
import type {
  ActivePatient,
  ExtraSessionRequest,
  PatientDocumentUploadPayload,
  PatientRegistrationUpdate,
  SaveSessionEvolutionPayload,
} from '../types/paciente';
import {
  buildPatientBriefReportPdfSpec,
  buildPatientRegistrationPdfSpec,
} from '../utils/patientExports';
import { PatientDocumentsTab } from './PatientDocumentsTab';
import { PatientEvolutionTab } from './PatientEvolutionTab';
import { PatientRegistrationDetails } from './PatientRegistrationDetails';
import { PatientStatusBadge } from './PatientStatusBadge';

export type PatientRecordDrawerTab = 'dados' | 'documentos' | 'evolucao';

export interface PatientRecordDrawerProps {
  patient: ActivePatient | null;
  hasClinicalAccess: boolean;
  canManageCycles: boolean;
  showDocumentsTab: boolean;
  canUploadDocuments?: boolean;
  canValidateDocuments?: boolean;
  downloadingDocumentId?: string | null;
  extraRequests: readonly ExtraSessionRequest[];
  onClose: () => void;
  onSaveRegistration: (patientId: string, updates: PatientRegistrationUpdate) => void;
  onSaveSession: (payload: SaveSessionEvolutionPayload) => void;
  onAddExtraSessionDirect: (patientId: string) => void;
  onRequestExtraSession: (patientId: string, justificativa: string) => void;
  onApproveDocument: (patientId: string, docId: string) => void;
  onRevokeDocumentApproval: (patientId: string, docId: string) => void;
  onUploadDocument: (patientId: string, payload: PatientDocumentUploadPayload) => void;
  onDownloadDocument: (docId: string, fileName: string) => Promise<void> | void;
  onRemoveCustomDocument: (patientId: string, docId: string) => void;
  onNotifyDownload?: (title: string, message: string) => void;
}

/**
 * Drawer unificado de Prontuário Clínico (perfis clínicos) / Ficha Cadastral (perfil administrativo).
 * Reutiliza `PatientRegistrationDetails` e protege alterações não salvas antes de fechar.
 */
export function PatientRecordDrawer({
  patient,
  hasClinicalAccess,
  canManageCycles,
  showDocumentsTab,
  canUploadDocuments = true,
  canValidateDocuments = true,
  downloadingDocumentId = null,
  extraRequests,
  onClose,
  onSaveRegistration,
  onSaveSession,
  onAddExtraSessionDirect,
  onRequestExtraSession,
  onApproveDocument,
  onRevokeDocumentApproval,
  onUploadDocument,
  onDownloadDocument,
  onRemoveCustomDocument,
  onNotifyDownload,
}: PatientRecordDrawerProps) {
  const defaultTab: PatientRecordDrawerTab = hasClinicalAccess ? 'evolucao' : 'dados';
  const [activeTab, setActiveTab] = useState<string>(defaultTab);
  const [isEditingRegistration, setIsEditingRegistration] = useState(false);
  const [isEvolutionDirty, setIsEvolutionDirty] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [downloadingKind, setDownloadingKind] = useState<'sheet' | 'brief' | null>(null);

  const patientId = patient?.id ?? null;

  useEffect(() => {
    if (!patientId) return;
    setActiveTab(hasClinicalAccess ? 'evolucao' : 'dados');
    setIsEditingRegistration(false);
    setIsEvolutionDirty(false);
    setConfirmDiscardOpen(false);
  }, [patientId, hasClinicalAccess]);

  if (!patient) {
    return null;
  }

  const isDirty = isEditingRegistration || isEvolutionDirty;

  function handleRequestClose() {
    if (isDirty) {
      setConfirmDiscardOpen(true);
      return;
    }
    onClose();
  }

  async function handleDownloadSheet() {
    if (!patient) return;
    setDownloadingKind('sheet');
    try {
      const spec = buildPatientRegistrationPdfSpec(patient, {
        includeClinical: hasClinicalAccess,
        extraHeaderSummary: [
          { label: 'Status do acompanhamento', value: patient.status },
          { label: 'Psicólogo(a) responsável', value: patient.psicologo },
          {
            label: 'Agenda fixa',
            value: patient.status === 'Ativo' ? patient.diaHorario : '—',
          },
          {
            label: 'Ciclo',
            value: `${patient.sessoesConcluidas}/${patient.totalSessoes} sessões`,
          },
        ],
      });
      await exportDocumentToPdf(spec, `Ficha_${patient.prontuario}.pdf`);
      onNotifyDownload?.(
        'Ficha em PDF gerada',
        `O arquivo Ficha_${patient.prontuario}.pdf (${patient.nome}) foi baixado com sucesso.`,
      );
    } finally {
      setDownloadingKind(null);
    }
  }

  async function handleDownloadBriefReport() {
    if (!patient || !hasClinicalAccess) return;
    setDownloadingKind('brief');
    try {
      const spec = buildPatientBriefReportPdfSpec(patient);
      await exportDocumentToPdf(spec, `Breve_Relato_${patient.prontuario}.pdf`);
      onNotifyDownload?.(
        'Breve relato em PDF gerado',
        `O arquivo Breve_Relato_${patient.prontuario}.pdf (${patient.nome}) foi baixado com sucesso.`,
      );
    } finally {
      setDownloadingKind(null);
    }
  }

  const tabItems: TabItem[] = [
    {
      id: 'dados',
      label: 'Dados cadastrais',
      icon: <IdentificationCard size={16} />,
      content: (
        <PatientRegistrationDetails
          patient={patient}
          hasClinicalAccess={hasClinicalAccess}
          canEdit={patient.status === 'Ativo'}
          onSaveRegistration={onSaveRegistration}
          onEditingChange={setIsEditingRegistration}
        />
      ),
    },
    ...(showDocumentsTab
      ? [
          {
            id: 'documentos',
            label: 'Documentação',
            icon: <FolderOpen size={16} />,
            content: (
              <PatientDocumentsTab
                patient={patient}
                podeEnviarDocumentos={canUploadDocuments && patient.status !== 'Arquivado'}
                podeValidarDocumentos={canValidateDocuments && patient.status !== 'Arquivado'}
                baixandoDocumentoId={downloadingDocumentId}
                onApproveDocument={onApproveDocument}
                onRevokeDocumentApproval={onRevokeDocumentApproval}
                onUploadDocument={onUploadDocument}
                onDownloadDocument={onDownloadDocument}
                onRemoveCustomDocument={onRemoveCustomDocument}
              />
            ),
          },
        ]
      : []),
    {
      id: 'evolucao',
      label: hasClinicalAccess ? 'Evolução clínica' : 'Frequência',
      icon: <ClipboardText size={16} />,
      content: (
        <PatientEvolutionTab
          patient={patient}
          hasClinicalAccess={hasClinicalAccess}
          canManageCycles={canManageCycles}
          extraRequests={extraRequests}
          onSaveSession={onSaveSession}
          onAddExtraSessionDirect={onAddExtraSessionDirect}
          onRequestExtraSession={onRequestExtraSession}
          onDirtyChange={setIsEvolutionDirty}
        />
      ),
    },
  ];

  return (
    <Drawer
      open={Boolean(patient)}
      onClose={handleRequestClose}
      closeOnEsc={!isDirty}
      closeOnBackdropClick={!isDirty}
      size="lg"
      title={hasClinicalAccess ? 'Prontuário clínico' : 'Ficha cadastral'}
      description={
        <div className="flex flex-col gap-1 tabular-nums">
          <span className="font-semibold text-text-primary">
            {patient.prontuario} • {patient.nome}
          </span>
          <span>Psicólogo: {patient.psicologo}</span>
          <span>Agenda fixa: {patient.status === 'Ativo' ? patient.diaHorario : '—'}</span>
          <div className="pt-1">
            <PatientStatusBadge status={patient.status} />
          </div>
        </div>
      }
      footer={
        confirmDiscardOpen ? (
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-medium text-warning-fg">
              Existem alterações não salvas. Deseja descartá-las e fechar o painel?
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setConfirmDiscardOpen(false)}>
                Continuar editando
              </Button>
              <Button variant="destructive" size="sm" onClick={onClose}>
                Descartar e fechar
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
                loading={downloadingKind === 'sheet'}
                disabled={downloadingKind !== null}
                onClick={() => void handleDownloadSheet()}
              >
                Baixar ficha
              </Button>
              {hasClinicalAccess && (
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<FileText size={16} />}
                  loading={downloadingKind === 'brief'}
                  disabled={downloadingKind !== null}
                  onClick={() => void handleDownloadBriefReport()}
                >
                  Baixar breve relato
                </Button>
              )}
              {isDirty && <Badge variant="warning">Alterações não salvas</Badge>}
            </div>

            <Button variant="secondary" onClick={handleRequestClose}>
              Fechar
            </Button>
          </div>
        )
      }
    >
      <Tabs
        ariaLabel="Seções do prontuário do paciente"
        value={activeTab}
        onChange={setActiveTab}
        items={tabItems}
      />
    </Drawer>
  );
}
