import { DownloadSimple, Users, X } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { Alert } from '../../../shared/components/ui/Alert';
import { Button } from '../../../shared/components/ui/Button';
import { Card } from '../../../shared/components/ui/Card';
import { EmptyState } from '../../../shared/components/ui/EmptyState';
import {
  FilterChipsBar,
  type ActiveFilterChip,
} from '../../../shared/components/ui/FilterChipsBar';
import { FilterSelect } from '../../../shared/components/ui/FilterSelect';
import { Pagination, type PageSizeOption } from '../../../shared/components/ui/Pagination';
import { SearchInput } from '../../../shared/components/ui/SearchInput';
import { Skeleton } from '../../../shared/components/ui/Skeleton';
import { useAuth } from '../../../shared/hooks/useAuth';
import { useRBAC } from '../../../shared/hooks/useRBAC';
import { PERMISSIONS } from '../../../shared/types/permissions';
import { exportTableToExcel } from '../../../shared/utils/excelExport';
import { PatientOutcomeDrawer } from '../components/PatientOutcomeDrawer';
import { PatientRecordDrawer } from '../components/PatientRecordDrawer';
import { PatientsMobileCards } from '../components/PatientsMobileCards';
import { PatientsTableView } from '../components/PatientsTableView';
import { ReassignPatientDrawer } from '../components/ReassignPatientDrawer';
import { usePacientes } from '../hooks/usePacientes';
import type {
  PatientOutcomeType,
  PatientSortDirection,
  PatientSortField,
  PatientStatusFilter,
} from '../types/paciente';
import {
  buildOperationalPatientsExcelSpec,
  filterPatients,
  sortPatients,
} from '../utils/pacientes';

/**
 * Página Pacientes (`/pacientes`).
 * Orquestra filtros combináveis, tabela responsiva, paginação e drawers de
 * Prontuário/Ficha, Remanejamento e Desfecho respeitando rigorosamente o RBAC e sigilo clínico.
 */
export function PacientesPage() {
  const { user, session } = useAuth();
  const { hasPermission } = useRBAC();

  const actorName = user?.nome ?? 'Equipe CACS';
  const isSimulatedDev = import.meta.env.DEV && Boolean(session?.isSimulated);
  const hasGlobalScope =
    hasPermission(PERMISSIONS.PACIENTES_VISUALIZAR_GLOBAL) ||
    hasPermission(PERMISSIONS.PACIENTES_VISUALIZAR_CADASTRAL);
  const isPsychologistScope =
    hasPermission(PERMISSIONS.PACIENTES_VISUALIZAR_VINCULADOS) && !hasGlobalScope;
  const hasClinicalAccess =
    hasPermission(PERMISSIONS.PRONTUARIO_VISUALIZAR_PROPRIOS) ||
    hasPermission(PERMISSIONS.PRONTUARIO_VISUALIZAR_SUPERVISAO);
  const canManageCycles = hasPermission(PERMISSIONS.PRONTUARIO_GERENCIAR_CICLOS);
  const canReassign = hasGlobalScope;
  const canManageOutcomes = canManageCycles || canReassign;
  const showDocumentsTab = hasGlobalScope;

  const {
    isLoading,
    loadError,
    retry,
    patients,
    psychologists,
    extraSessionRequests,
    feedback,
    setFeedback,
    clearFeedback,
    saveRegistration,
    saveSessionEvolution,
    addExtraSessionDirect,
    requestExtraSession,
    approveDocument,
    revokeDocumentApproval,
    uploadDocument,
    downloadDocument,
    downloadingDocumentId,
    removeCustomDocument,
    reassignPatient,
    registerOutcome,
    reactivatePatient,
  } = usePacientes(actorName, isSimulatedDev);

  // Filtros combináveis, ordenação e paginação
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<PatientStatusFilter>('Todos');
  const [psychFilter, setPsychFilter] = useState<string>('todos');
  const [sortField, setSortField] = useState<PatientSortField>('nome');
  const [sortDirection, setSortDirection] = useState<PatientSortDirection>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSizeOption>(10);

  // Drawers ativos
  const [recordTargetId, setRecordTargetId] = useState<string | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState<string | null>(null);
  const [outcomeTarget, setOutcomeTarget] = useState<{
    id: string;
    initialOutcome?: PatientOutcomeType | '';
  } | null>(null);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const effectivePsychFilter = isPsychologistScope ? 'todos' : psychFilter;

  const psychologistFilterOptions = useMemo(() => {
    const names = new Set<string>(psychologists.map((item) => item.nome));
    for (const patient of patients) {
      if (patient.psicologo) names.add(patient.psicologo);
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [psychologists, patients]);

  const filteredAndSorted = useMemo(() => {
    const filtered = filterPatients(patients, {
      query: searchQuery,
      status: statusFilter,
      psychologist: effectivePsychFilter,
      scopedPsychologistName: isPsychologistScope ? actorName : undefined,
    });
    return sortPatients(filtered, sortField, sortDirection);
  }, [
    patients,
    searchQuery,
    statusFilter,
    effectivePsychFilter,
    isPsychologistScope,
    actorName,
    sortField,
    sortDirection,
  ]);

  const totalItems = filteredAndSorted.length;
  const effectivePageSize = pageSize === 'all' ? Math.max(1, totalItems) : pageSize;
  const safePage = Math.min(page, Math.max(1, Math.ceil(totalItems / effectivePageSize)));
  const startIndex = (safePage - 1) * effectivePageSize;
  const pageItems = filteredAndSorted.slice(startIndex, startIndex + effectivePageSize);

  const recordPatient = useMemo(
    () => (recordTargetId ? (patients.find((p) => p.id === recordTargetId) ?? null) : null),
    [recordTargetId, patients],
  );

  const reassignPatientTarget = useMemo(
    () => (reassignTargetId ? (patients.find((p) => p.id === reassignTargetId) ?? null) : null),
    [reassignTargetId, patients],
  );

  const outcomePatientTarget = useMemo(
    () => (outcomeTarget ? (patients.find((p) => p.id === outcomeTarget.id) ?? null) : null),
    [outcomeTarget, patients],
  );

  const activeFilterChips = useMemo<ActiveFilterChip[]>(() => {
    const chips: ActiveFilterChip[] = [];
    if (searchQuery.trim()) {
      chips.push({
        key: 'search',
        label: `Busca: "${searchQuery.trim()}"`,
        onRemove: () => {
          setSearchQuery('');
          setPage(1);
        },
      });
    }
    if (statusFilter !== 'Todos') {
      chips.push({
        key: 'status',
        label: `Status: ${statusFilter}`,
        onRemove: () => {
          setStatusFilter('Todos');
          setPage(1);
        },
      });
    }
    if (!isPsychologistScope && effectivePsychFilter !== 'todos') {
      chips.push({
        key: 'psych',
        label: `Psicólogo: ${effectivePsychFilter}`,
        onRemove: () => {
          setPsychFilter('todos');
          setPage(1);
        },
      });
    }
    return chips;
  }, [searchQuery, statusFilter, isPsychologistScope, effectivePsychFilter]);

  function resetFilters() {
    setSearchQuery('');
    setStatusFilter('Todos');
    setPsychFilter('todos');
    setPage(1);
  }

  function handleSortColumn(field: PatientSortField) {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'status' || field === 'ciclo' ? 'desc' : 'asc');
    }
    setPage(1);
  }

  async function handleExportExcel() {
    setIsExportingExcel(true);
    try {
      await exportTableToExcel(
        buildOperationalPatientsExcelSpec(filteredAndSorted),
        'Pacientes_CACS.xlsx',
      );
      setFeedback({
        variant: 'info',
        title: 'Planilha Excel exportada',
        message:
          'Arquivo Pacientes_CACS.xlsx gerado exclusivamente com metadados operacionais (sem anamnese ou evolução clínica).',
      });
    } catch {
      setFeedback({
        variant: 'danger',
        title: 'Erro ao exportar planilha',
        message: 'Não foi possível gerar o arquivo Excel (.xlsx). Tente novamente.',
      });
    } finally {
      setIsExportingExcel(false);
    }
  }

  const recordExtraRequests = useMemo(
    () =>
      recordPatient
        ? extraSessionRequests.filter((req) => req.patientId === recordPatient.id)
        : [],
    [extraSessionRequests, recordPatient],
  );

  return (
    <section className="space-y-5">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0 space-y-1">
          <h1 className="text-[26px] font-bold leading-[1.25] tracking-tight text-text-primary sm:text-[28px]">
            Pacientes
          </h1>
          <p className="text-sm text-text-secondary">
            {isPsychologistScope
              ? 'Acompanhamento de evolução clínica, prontuários e sessões dos seus pacientes vinculados.'
              : hasClinicalAccess
                ? 'Acompanhamento de evolução clínica, remanejamento de psicólogos, conclusão, interrupção e controle de horários.'
                : 'Base cadastral de pacientes, controle de frequência, remanejamento de psicólogos e desfechos operacionais.'}
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:flex-nowrap">
          <Button
            variant="secondary"
            leftIcon={<DownloadSimple size={18} />}
            loading={isExportingExcel}
            onClick={() => void handleExportExcel()}
            className="flex-1 sm:flex-none"
          >
            Exportar pacientes
          </Button>
        </div>
      </header>

      {feedback && (
        <Alert variant={feedback.variant} title={feedback.title}>
          <div className="flex items-start justify-between gap-3">
            <span>{feedback.message}</span>
            <button
              type="button"
              onClick={clearFeedback}
              aria-label="Dispensar aviso"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded hover:bg-surface-primary/30"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </Alert>
      )}

      {loadError && (
        <Alert variant="danger" title="Não foi possível carregar os pacientes">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{loadError}</span>
            <Button variant="secondary" size="sm" onClick={retry}>
              Tentar novamente
            </Button>
          </div>
        </Alert>
      )}

      {/* Barra de busca e filtros combináveis */}
      <Card padding="sm" className="space-y-3">
        <div className="flex flex-col items-stretch gap-2.5 lg:flex-row lg:items-center">
          <SearchInput
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setPage(1);
            }}
            placeholder={
              isPsychologistScope
                ? 'Buscar por nome, CPF, telefone, e-mail ou horário...'
                : 'Buscar por nome, CPF, telefone, e-mail, psicólogo ou horário...'
            }
            aria-label="Buscar pacientes"
          />

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:shrink-0 lg:items-center">
            <FilterSelect
              aria-label="Filtrar por status do acompanhamento"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as PatientStatusFilter);
                setPage(1);
              }}
              options={[
                { value: 'Todos', label: 'Status: Todos' },
                { value: 'Ativo', label: 'Ativo' },
                { value: 'Concluído', label: 'Concluído' },
                { value: 'Interrompido', label: 'Interrompido' },
                { value: 'Arquivado', label: 'Arquivado' },
              ]}
            />

            {!isPsychologistScope && (
              <FilterSelect
                aria-label="Filtrar por psicólogo voluntário"
                value={psychFilter}
                onChange={(event) => {
                  setPsychFilter(event.target.value);
                  setPage(1);
                }}
                options={[
                  { value: 'todos', label: 'Psicólogo: Todos' },
                  ...psychologistFilterOptions.map((name) => ({ value: name, label: name })),
                ]}
              />
            )}
          </div>
        </div>

        <FilterChipsBar chips={activeFilterChips} onClearAll={resetFilters} />
      </Card>

      {/* Tabela Desktop (>= md) + Cards Mobile (< md) */}
      <Card padding="none" className="overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-border-default bg-surface-secondary px-4 py-2.5 text-xs md:hidden">
          <label htmlFor="patients-mobile-sort" className="font-medium text-text-muted">
            Ordenar por:
          </label>
          <FilterSelect
            id="patients-mobile-sort"
            size="sm"
            value={`${sortField}:${sortDirection}`}
            onChange={(event) => {
              const [field, dir] = event.target.value.split(':') as [
                PatientSortField,
                PatientSortDirection,
              ];
              setSortField(field);
              setSortDirection(dir);
              setPage(1);
            }}
            options={[
              { value: 'nome:asc', label: 'Nome (A–Z)' },
              { value: 'nome:desc', label: 'Nome (Z–A)' },
              { value: 'status:desc', label: 'Status' },
              { value: 'diaHorario:asc', label: 'Agenda fixa' },
              { value: 'ciclo:desc', label: 'Progresso do ciclo' },
            ]}
          />
        </div>

        {isLoading ? (
          <div className="space-y-3 p-4" role="status" aria-label="Carregando lista de pacientes">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        ) : pageItems.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Users size={22} />}
              title="Nenhum paciente encontrado"
              description={
                activeFilterChips.length > 0
                  ? 'Não há registros correspondentes aos filtros ou busca selecionados.'
                  : 'Não existem pacientes vinculados disponíveis nesta visualização.'
              }
              action={
                activeFilterChips.length > 0 ? (
                  <Button variant="secondary" onClick={resetFilters}>
                    Limpar filtros
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            <PatientsMobileCards
              items={pageItems}
              isPsychologistScope={isPsychologistScope}
              hasClinicalAccess={hasClinicalAccess}
              canReassign={canReassign}
              canManageOutcomes={canManageOutcomes}
              onOpenRecord={setRecordTargetId}
              onReassign={setReassignTargetId}
              onOpenOutcome={(id) => setOutcomeTarget({ id })}
              onReactivate={reactivatePatient}
              onRequestArchive={(id) => setOutcomeTarget({ id, initialOutcome: 'Arquivar' })}
            />

            <PatientsTableView
              items={pageItems}
              hasClinicalAccess={hasClinicalAccess}
              canReassign={canReassign}
              canManageOutcomes={canManageOutcomes}
              sortField={sortField}
              sortDirection={sortDirection}
              onSort={handleSortColumn}
              onOpenRecord={setRecordTargetId}
              onReassign={setReassignTargetId}
              onOpenOutcome={(id) => setOutcomeTarget({ id })}
              onReactivate={reactivatePatient}
              onRequestArchive={(id) => setOutcomeTarget({ id, initialOutcome: 'Arquivar' })}
            />
          </>
        )}

        <Pagination
          totalItems={totalItems}
          page={safePage}
          pageSize={pageSize}
          itemLabelSingular="paciente"
          itemLabelPlural="pacientes"
          onPageChange={setPage}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
        />
      </Card>

      {/* Drawers contextuais */}
      <PatientRecordDrawer
        patient={recordPatient}
        hasClinicalAccess={hasClinicalAccess}
        canManageCycles={canManageCycles}
        showDocumentsTab={showDocumentsTab}
        canUploadDocuments={hasGlobalScope}
        canValidateDocuments={hasGlobalScope}
        downloadingDocumentId={downloadingDocumentId}
        extraRequests={recordExtraRequests}
        onClose={() => setRecordTargetId(null)}
        onSaveRegistration={saveRegistration}
        onSaveSession={saveSessionEvolution}
        onAddExtraSessionDirect={addExtraSessionDirect}
        onRequestExtraSession={requestExtraSession}
        onApproveDocument={approveDocument}
        onRevokeDocumentApproval={revokeDocumentApproval}
        onUploadDocument={uploadDocument}
        onDownloadDocument={downloadDocument}
        onRemoveCustomDocument={removeCustomDocument}
        onNotifyDownload={(title, message) =>
          setFeedback({ variant: 'info', title, message })
        }
      />

      <ReassignPatientDrawer
        patient={reassignPatientTarget}
        allPatients={patients}
        psychologists={psychologists}
        onClose={() => setReassignTargetId(null)}
        onConfirmReassign={reassignPatient}
      />

      <PatientOutcomeDrawer
        patient={outcomePatientTarget}
        initialOutcome={outcomeTarget?.initialOutcome}
        canManageCycles={canManageCycles}
        onClose={() => setOutcomeTarget(null)}
        onConfirmOutcome={registerOutcome}
      />
    </section>
  );
}
