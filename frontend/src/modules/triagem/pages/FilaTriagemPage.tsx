import { DownloadSimple, Tray, UserPlus, X } from '@phosphor-icons/react';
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
import { DismissQueueDrawer } from '../components/DismissQueueDrawer';
import { MatchPsychologistDrawer } from '../components/MatchPsychologistDrawer';
import { NewQueuePatientDrawer } from '../components/NewQueuePatientDrawer';
import { QueueMobileCards } from '../components/QueueMobileCards';
import { QueueTableView } from '../components/QueueTableView';
import {
  TriagemInspectionDrawer,
  type TriagemDrawerTab,
} from '../components/TriagemInspectionDrawer';
import { useFilaTriagem } from '../hooks/useFilaTriagem';
import type {
  QueueDocFilter,
  QueueOriginFilter,
  QueuePriorityFilter,
  QueueSortField,
  SortDirection,
} from '../types/triagem';
import {
  buildOperationalQueueExcelSpec,
  filterQueueItems,
  sortQueueItems,
} from '../utils/triagem';

const PRIORITY_FILTER_LABELS: Record<QueuePriorityFilter, string> = {
  todas: 'Todas',
  Alta: 'Alta',
  Média: 'Média',
  Baixa: 'Baixa',
};

const DOC_FILTER_LABELS: Record<QueueDocFilter, string> = {
  todas: 'Todas',
  Docs_Aprovados: 'Completa',
  Docs_EmAnalise: 'Em análise',
  TCLE_Pendente: 'Pendente',
};

const ORIGIN_FILTER_LABELS: Record<QueueOriginFilter, string> = {
  todas: 'Fila ativa (todas origens)',
  CRAS: 'Encaminhamento CRAS',
  Assistente_Social: 'Assistente Social',
  Espontanea: 'Inscrição espontânea',
  Desfecho: 'Saída da fila (Desfecho)',
};

/**
 * Página Fila de Triagem (`/fila-triagem`).
 * Orquestra filtros, paginação, visualizações desktop/mobile e drawers contextuais,
 * delegando o estado e as regras do domínio ao hook `useFilaTriagem`.
 */
export function FilaTriagemPage() {
  const { user, session } = useAuth();
  const { hasPermission, hasClinicalAccess } = useRBAC();

  const canTriageAndMatch = hasPermission(PERMISSIONS.FILA_TRIAGEM_TRIAR_VINCULAR);
  const canClassifyClinicalUrgency = hasPermission(PERMISSIONS.FILA_TRIAGEM_CLASSIFICAR_URGENCIA);
  const canRegisterPatient = hasPermission(PERMISSIONS.PACIENTES_CADASTRAR) || canTriageAndMatch;
  const actorName = user?.nome ?? 'Equipe CACS';
  const isSimulatedDev = import.meta.env.DEV && Boolean(session?.isSimulated);

  const {
    isLoading,
    loadError,
    retry,
    waitingQueue,
    dismissedQueue,
    psychologists,
    nextProntuario,
    feedback,
    setFeedback,
    clearFeedback,
    saveTriage,
    saveRegistration,
    approveDocument,
    revokeDocumentApproval,
    uploadDocument,
    downloadDocument,
    downloadingDocumentId,
    removeCustomDocument,
    confirmMatch,
    confirmDismiss,
    reactivateDismissed,
    createPatient,
  } = useFilaTriagem(actorName, isSimulatedDev);

  // Filtros combináveis, ordenação e paginação
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<QueuePriorityFilter>('todas');
  const [docFilter, setDocFilter] = useState<QueueDocFilter>('todas');
  const [originFilter, setOriginFilter] = useState<QueueOriginFilter>('todas');
  const [sortField, setSortField] = useState<QueueSortField>('prioridade');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSizeOption>(10);

  // Drawers ativos
  const [inspectTarget, setInspectTarget] = useState<{
    id: string;
    tab: TriagemDrawerTab;
  } | null>(null);
  const [matchTargetId, setMatchTargetId] = useState<string | null>(null);
  const [dismissTargetId, setDismissTargetId] = useState<string | null>(null);
  const [newPatientOpen, setNewPatientOpen] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const isDismissedView = originFilter === 'Desfecho';
  const sourceList = isDismissedView ? dismissedQueue : waitingQueue;

  const filteredAndSorted = useMemo(() => {
    const filtered = filterQueueItems(sourceList, {
      query: searchQuery,
      priority: priorityFilter,
      doc: docFilter,
      origin: originFilter,
      includeClinicalSearch: canTriageAndMatch,
    });
    return sortQueueItems(filtered, sortField, sortDirection);
  }, [
    sourceList,
    searchQuery,
    priorityFilter,
    docFilter,
    originFilter,
    canTriageAndMatch,
    sortField,
    sortDirection,
  ]);

  const totalItems = filteredAndSorted.length;
  const effectivePageSize = pageSize === 'all' ? Math.max(1, totalItems) : pageSize;
  const safePage = Math.min(page, Math.max(1, Math.ceil(totalItems / effectivePageSize)));
  const startIndex = (safePage - 1) * effectivePageSize;
  const pageItems = filteredAndSorted.slice(startIndex, startIndex + effectivePageSize);

  const inspectPatient = useMemo(() => {
    if (!inspectTarget) return null;
    return (
      waitingQueue.find((p) => p.id === inspectTarget.id) ??
      dismissedQueue.find((p) => p.id === inspectTarget.id) ??
      null
    );
  }, [inspectTarget, waitingQueue, dismissedQueue]);

  const matchPatient = useMemo(
    () => (matchTargetId ? (waitingQueue.find((p) => p.id === matchTargetId) ?? null) : null),
    [matchTargetId, waitingQueue],
  );

  const dismissPatient = useMemo(
    () => (dismissTargetId ? (waitingQueue.find((p) => p.id === dismissTargetId) ?? null) : null),
    [dismissTargetId, waitingQueue],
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
    if (priorityFilter !== 'todas') {
      chips.push({
        key: 'priority',
        label: `Prioridade: ${PRIORITY_FILTER_LABELS[priorityFilter]}`,
        onRemove: () => {
          setPriorityFilter('todas');
          setPage(1);
        },
      });
    }
    if (docFilter !== 'todas') {
      chips.push({
        key: 'doc',
        label: `Documentação: ${DOC_FILTER_LABELS[docFilter]}`,
        onRemove: () => {
          setDocFilter('todas');
          setPage(1);
        },
      });
    }
    if (originFilter !== 'todas') {
      chips.push({
        key: 'origin',
        label: `Situação/Origem: ${ORIGIN_FILTER_LABELS[originFilter]}`,
        onRemove: () => {
          setOriginFilter('todas');
          setPage(1);
        },
      });
    }
    return chips;
  }, [searchQuery, priorityFilter, docFilter, originFilter]);

  function resetFilters() {
    setSearchQuery('');
    setPriorityFilter('todas');
    setDocFilter('todas');
    setOriginFilter('todas');
    setPage(1);
  }

  function handleSortColumn(field: QueueSortField) {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'prioridade' || field === 'dataInscricao' ? 'desc' : 'asc');
    }
    setPage(1);
  }

  async function handleExportExcel() {
    setIsExportingExcel(true);
    try {
      await exportTableToExcel(
        buildOperationalQueueExcelSpec(filteredAndSorted),
        'Fila_Triagem_CACS.xlsx',
      );
      setFeedback({
        variant: 'info',
        title: 'Planilha Excel exportada',
        message:
          'Arquivo Fila_Triagem_CACS.xlsx gerado somente com metadados operacionais (sem parecer clínico ou conteúdo de PEP).',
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

  return (
    <section className="space-y-5">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0 space-y-1">
          <h1 className="text-[26px] font-bold leading-[1.25] tracking-tight text-text-primary sm:text-[28px]">
            Fila de Triagem
          </h1>
          <p className="text-sm text-text-secondary">
            Priorização assistencial, conferência documental e vinculação aos psicólogos
            voluntários.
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
            Exportar fila
          </Button>

          {canRegisterPatient && (
            <Button
              variant="primary"
              leftIcon={<UserPlus size={18} />}
              onClick={() => setNewPatientOpen(true)}
              className="flex-1 sm:flex-none"
            >
              Cadastrar paciente na fila
            </Button>
          )}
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
        <Alert variant="danger" title="Não foi possível carregar a Fila de Triagem">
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
              canTriageAndMatch
                ? 'Buscar por paciente, prontuário, telefone, origem ou queixa...'
                : 'Buscar por paciente, prontuário, telefone ou origem...'
            }
            aria-label="Buscar pacientes na fila de triagem"
          />

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:shrink-0 lg:items-center">
            <FilterSelect
              aria-label="Filtrar por prioridade"
              value={priorityFilter}
              onChange={(event) => {
                setPriorityFilter(event.target.value as QueuePriorityFilter);
                setPage(1);
              }}
              options={[
                { value: 'todas', label: 'Prioridade: Todas' },
                { value: 'Alta', label: 'Alta' },
                { value: 'Média', label: 'Média' },
                { value: 'Baixa', label: 'Baixa' },
              ]}
            />

            <FilterSelect
              aria-label="Filtrar por situação documental"
              value={docFilter}
              onChange={(event) => {
                setDocFilter(event.target.value as QueueDocFilter);
                setPage(1);
              }}
              options={[
                { value: 'todas', label: 'Documentação: Todas' },
                { value: 'Docs_Aprovados', label: 'Completa' },
                { value: 'Docs_EmAnalise', label: 'Em análise' },
                { value: 'TCLE_Pendente', label: 'Pendente' },
              ]}
            />

            <FilterSelect
              aria-label="Filtrar por origem ou situação na fila"
              value={originFilter}
              onChange={(event) => {
                setOriginFilter(event.target.value as QueueOriginFilter);
                setPage(1);
              }}
              options={[
                { value: 'todas', label: 'Fila ativa (todas origens)' },
                { value: 'CRAS', label: 'Encaminhamento CRAS' },
                { value: 'Assistente_Social', label: 'Assistente Social' },
                { value: 'Espontanea', label: 'Inscrição espontânea' },
                { value: 'Desfecho', label: 'Saída da fila (Desfecho)' },
              ]}
            />
          </div>
        </div>

        <FilterChipsBar chips={activeFilterChips} onClearAll={resetFilters} />
      </Card>

      {/* Tabela Desktop (>= md) + Cards Mobile (< md) */}
      <Card padding="none" className="overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-border-default bg-surface-secondary px-4 py-2.5 text-xs md:hidden">
          <label htmlFor="queue-mobile-sort" className="font-medium text-text-muted">
            Ordenar por:
          </label>
          <FilterSelect
            id="queue-mobile-sort"
            size="sm"
            value={`${sortField}:${sortDirection}`}
            onChange={(event) => {
              const [field, dir] = event.target.value.split(':') as [
                QueueSortField,
                SortDirection,
              ];
              setSortField(field);
              setSortDirection(dir);
              setPage(1);
            }}
            options={[
              { value: 'prioridade:desc', label: 'Prioridade (maior)' },
              { value: 'dataInscricao:desc', label: 'Tempo de espera' },
              { value: 'nome:asc', label: 'Nome (A–Z)' },
              { value: 'tcle:desc', label: 'Documentação' },
              { value: 'origem:asc', label: 'Origem' },
            ]}
          />
        </div>

        {isLoading ? (
          <div className="space-y-3 p-4" role="status" aria-label="Carregando fila de triagem">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        ) : pageItems.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Tray size={22} />}
              title={
                isDismissedView
                  ? 'Nenhum desfecho registrado'
                  : 'Nenhum paciente encontrado na fila'
              }
              description={
                activeFilterChips.length > 0
                  ? 'Nenhum registro corresponde aos filtros aplicados. Remova os filtros para visualizar os demais registros.'
                  : 'Não existem registros disponíveis nesta visualização no momento.'
              }
              action={
                activeFilterChips.length > 0 ? (
                  <Button variant="secondary" onClick={resetFilters}>
                    Limpar filtros
                  </Button>
                ) : canRegisterPatient && !isDismissedView ? (
                  <Button variant="primary" onClick={() => setNewPatientOpen(true)}>
                    Cadastrar paciente na fila
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            <QueueMobileCards
              items={pageItems}
              isDismissedView={isDismissedView}
              canTriageAndMatch={canTriageAndMatch}
              onInspect={(id, tab) => setInspectTarget({ id, tab })}
              onMatch={setMatchTargetId}
              onDismiss={setDismissTargetId}
              onReactivate={reactivateDismissed}
            />

            <QueueTableView
              items={pageItems}
              isDismissedView={isDismissedView}
              canTriageAndMatch={canTriageAndMatch}
              sortField={sortField}
              sortDirection={sortDirection}
              onSort={handleSortColumn}
              onInspect={(id, tab) => setInspectTarget({ id, tab })}
              onMatch={setMatchTargetId}
              onDismiss={setDismissTargetId}
              onReactivate={reactivateDismissed}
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
      <TriagemInspectionDrawer
        patient={inspectPatient}
        initialTab={inspectTarget?.tab}
        hasClinicalAccess={hasClinicalAccess}
        canEditClinicalTriage={canClassifyClinicalUrgency}
        canManageDocuments={canTriageAndMatch}
        downloadingDocumentId={downloadingDocumentId}
        onClose={() => setInspectTarget(null)}
        onSaveTriage={saveTriage}
        onSaveRegistration={saveRegistration}
        onApproveDocument={approveDocument}
        onRevokeDocumentApproval={revokeDocumentApproval}
        onUploadDocument={uploadDocument}
        onDownloadDocument={downloadDocument}
        onRemoveCustomDocument={removeCustomDocument}
        onNotifyDownload={(title, message) =>
          setFeedback({ variant: 'info', title, message })
        }
      />

      <MatchPsychologistDrawer
        patient={matchPatient}
        psychologists={psychologists}
        onClose={() => setMatchTargetId(null)}
        onConfirmMatch={confirmMatch}
      />

      <DismissQueueDrawer
        patient={dismissPatient}
        onClose={() => setDismissTargetId(null)}
        onConfirmDismiss={confirmDismiss}
      />

      <NewQueuePatientDrawer
        open={newPatientOpen}
        nextProntuario={nextProntuario}
        canAssignPriority={canClassifyClinicalUrgency}
        onClose={() => setNewPatientOpen(false)}
        onCreatePatient={(input) => {
          createPatient(input);
          setOriginFilter('todas');
          setPage(1);
        }}
      />
    </section>
  );
}
