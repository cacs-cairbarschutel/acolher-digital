import { Check, CheckCircle, Clock, FileArrowUp, Trash, UploadSimple } from '@phosphor-icons/react';
import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { Alert } from './Alert';
import { Badge, type BadgeVariant } from './Badge';
import { Button } from './Button';
import { Input } from './Input';
import { Select, type SelectOption } from './Select';

export type ChecklistDocumentStatus = 'Pendente' | 'Anexado' | 'Assinado' | 'Aprovado';

export interface ChecklistDocumentItem {
  id: string;
  nome: string;
  arquivo: string | null;
  status: ChecklistDocumentStatus;
  enviadoPor?: string;
  enviadoEm?: string;
  aprovadoPor?: string | null;
  aprovadoEm?: string | null;
  custom?: boolean;
}

export interface DocumentUploadSelection {
  fileName: string;
  docTypeId: string;
  docLabel: string;
}

export interface DocumentsChecklistPanelProps {
  /** Chave do contexto atual (ex.: patient.id) para resetar estado transitório de upload. */
  contextKey: string;
  subtitle: string;
  uploadTitle: string;
  emptyMessage: string;
  documents: readonly ChecklistDocumentItem[];
  documentTypeOptions: readonly SelectOption[];
  defaultDocType?: string;
  onApprove: (docId: string) => void;
  onRevokeApproval: (docId: string) => void;
  onUpload: (payload: DocumentUploadSelection) => void;
  onRemoveCustom: (docId: string) => void;
}

const DOC_STATUS_VARIANT: Record<ChecklistDocumentStatus, BadgeVariant> = {
  Aprovado: 'success',
  Anexado: 'info',
  Assinado: 'info',
  Pendente: 'warning',
};

/**
 * Painel reutilizável de conferência documental e anexo por tipo (TCLE, RG/CNH, Comprovante, etc.).
 * Compartilhado entre Triagem e Pacientes (e futuros módulos de Voluntários/Documentos).
 */
export function DocumentsChecklistPanel({
  contextKey,
  subtitle,
  uploadTitle,
  emptyMessage,
  documents,
  documentTypeOptions,
  defaultDocType = 'termo_responsabilidade',
  onApprove,
  onRevokeApproval,
  onUpload,
  onRemoveCustom,
}: DocumentsChecklistPanelProps) {
  const [uploadPanelOpen, setUploadPanelOpen] = useState(false);
  const [selectedDocType, setSelectedDocType] = useState<string>(defaultDocType);
  const [customDocLabel, setCustomDocLabel] = useState('');
  const [selectedFileName, setSelectedFileName] = useState('');
  const [customLabelError, setCustomLabelError] = useState<string | undefined>(undefined);
  const [fileError, setFileError] = useState<string | undefined>(undefined);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const fileInputId = useId();

  useEffect(() => {
    setUploadPanelOpen(false);
    setSelectedDocType(defaultDocType);
    setCustomDocLabel('');
    setSelectedFileName('');
    setCustomLabelError(undefined);
    setFileError(undefined);
  }, [contextKey, defaultDocType]);

  function openUploadPanel(preselectedDocType?: string) {
    const validPreset =
      preselectedDocType && documentTypeOptions.some((opt) => opt.value === preselectedDocType)
        ? preselectedDocType
        : defaultDocType;
    setSelectedDocType(validPreset);
    setCustomDocLabel('');
    setSelectedFileName('');
    setCustomLabelError(undefined);
    setFileError(undefined);
    setUploadPanelOpen(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function closeUploadPanel() {
    setUploadPanelOpen(false);
    setCustomLabelError(undefined);
    setFileError(undefined);
    setSelectedFileName('');
    setCustomDocLabel('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setSelectedFileName(file ? file.name : '');
    if (fileError) setFileError(undefined);
  }

  function handleConfirmUpload() {
    let hasError = false;

    if (selectedDocType === 'outro' && !customDocLabel.trim()) {
      setCustomLabelError('Informe o nome ou tipo do documento antes de anexar.');
      hasError = true;
    }

    if (!selectedFileName) {
      setFileError('Selecione um arquivo do dispositivo para concluir o anexo.');
      hasError = true;
    }

    if (hasError) return;

    const matchedOption = documentTypeOptions.find((opt) => opt.value === selectedDocType);
    const docLabel =
      selectedDocType === 'outro'
        ? customDocLabel.trim()
        : (matchedOption?.label ?? 'Documento anexo');

    onUpload({
      fileName: selectedFileName,
      docTypeId: selectedDocType,
      docLabel,
    });
    closeUploadPanel();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-3">
        <p className="text-xs font-medium text-text-muted">{subtitle}</p>
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<UploadSimple size={16} />}
          onClick={() => openUploadPanel()}
        >
          Anexar documento
        </Button>
      </div>

      {uploadPanelOpen && (
        <div className="space-y-3.5 rounded-[var(--radius-card)] border border-info-border bg-surface-secondary p-4">
          <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-text-primary">
            <FileArrowUp size={18} className="text-brand-blue-interactive" aria-hidden="true" />
            <span>{uploadTitle}</span>
          </h3>

          <Select
            label="Tipo de documento"
            required
            options={documentTypeOptions}
            value={selectedDocType}
            onChange={(event) => {
              setSelectedDocType(event.target.value);
              setCustomLabelError(undefined);
            }}
          />

          {selectedDocType === 'outro' && (
            <Input
              label="Identificação do documento"
              required
              placeholder="Ex.: Declaração escolar, Receita médica, Relatório CRAS"
              value={customDocLabel}
              error={customLabelError}
              onChange={(event) => {
                setCustomDocLabel(event.target.value);
                if (customLabelError) setCustomLabelError(undefined);
              }}
            />
          )}

          <div className="space-y-1.5">
            <label htmlFor={fileInputId} className="block text-sm font-medium text-text-primary">
              Arquivo (PDF ou imagem){' '}
              <span className="text-xs font-normal text-text-muted">(obrigatório)</span>
            </label>
            <input
              ref={fileInputRef}
              id={fileInputId}
              type="file"
              accept=".pdf,image/*"
              aria-invalid={fileError ? true : undefined}
              onChange={handleFileSelected}
              className="block w-full cursor-pointer rounded-[var(--radius-control)] border border-border-strong bg-surface-control px-3 py-2 text-xs text-text-primary file:mr-3 file:cursor-pointer file:rounded file:border-0 file:bg-brand-blue-soft file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-brand-blue-interactive"
            />
            {fileError && (
              <p role="alert" className="text-xs font-medium text-danger-fg">
                {fileError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={closeUploadPanel}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<UploadSimple size={15} />}
              onClick={handleConfirmUpload}
            >
              Confirmar anexo
            </Button>
          </div>
        </div>
      )}

      {documents.length === 0 ? (
        <Alert variant="info">{emptyMessage}</Alert>
      ) : (
        <ul className="space-y-2.5">
          {documents.map((doc) => {
            const isApproved = doc.status === 'Aprovado';
            const hasFile = Boolean(doc.arquivo);

            return (
              <li
                key={doc.id}
                className="flex flex-col justify-between gap-3 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-3.5 sm:flex-row sm:items-start"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-text-primary">{doc.nome}</span>
                    <Badge
                      variant={DOC_STATUS_VARIANT[doc.status]}
                      icon={isApproved ? <CheckCircle size={13} /> : <Clock size={13} />}
                    >
                      {doc.status}
                    </Badge>
                  </div>

                  {hasFile ? (
                    <div className="space-y-0.5 text-xs text-text-secondary">
                      <p className="break-all font-medium text-text-primary">{doc.arquivo}</p>
                      {doc.enviadoPor && (
                        <p className="tabular-nums">
                          Enviado por {doc.enviadoPor}
                          {doc.enviadoEm ? ` em ${doc.enviadoEm}` : ''}
                        </p>
                      )}
                      {isApproved && doc.aprovadoPor && (
                        <p className="font-medium text-success-fg tabular-nums">
                          Aprovado por {doc.aprovadoPor}
                          {doc.aprovadoEm ? ` em ${doc.aprovadoEm}` : ''}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-text-muted">Aguardando envio do arquivo.</p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  {!hasFile && (
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<UploadSimple size={15} />}
                      onClick={() => openUploadPanel(doc.id)}
                    >
                      Anexar
                    </Button>
                  )}
                  {hasFile && !isApproved && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Check size={15} />}
                      onClick={() => onApprove(doc.id)}
                    >
                      Aprovar
                    </Button>
                  )}
                  {hasFile && isApproved && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onRevokeApproval(doc.id)}
                    >
                      Reavaliar
                    </Button>
                  )}
                  {doc.custom && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onRemoveCustom(doc.id)}
                      aria-label={`Remover ${doc.nome}`}
                      className="text-danger-fg hover:bg-danger-bg"
                    >
                      <Trash size={15} />
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
