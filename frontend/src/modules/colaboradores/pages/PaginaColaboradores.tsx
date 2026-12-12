import { DownloadSimple, HandHeart, X } from '@phosphor-icons/react';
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
import { exportTableToExcel } from '../../../shared/utils/excelExport';
import { CardsColaboradoresMobile } from '../components/CardsColaboradoresMobile';
import { DrawerDetalhesColaborador } from '../components/DrawerDetalhesColaborador';
import { ModalConfirmacaoStatus } from '../components/ModalConfirmacaoStatus';
import { TabelaColaboradores } from '../components/TabelaColaboradores';
import { useColaboradores } from '../hooks/useColaboradores';
import type {
  AcaoAlteracaoStatusColaborador,
  CampoOrdenacaoColaborador,
  DirecaoOrdenacaoColaborador,
  FiltroModalidadeColaborador,
  FiltroStatusColaborador,
} from '../types/colaborador';
import {
  ROTULO_MODALIDADE_ATENDIMENTO,
  ROTULO_STATUS_COLABORADOR,
  extrairEspecialidadesDisponiveis,
  filtrarColaboradores,
  montarPlanilhaColaboradores,
  obterPermissoesColaborador,
  ordenarColaboradores,
} from '../utils/colaboradores';

/**
 * Página Psicólogos Voluntários (`/psicologos-voluntarios`).
 * Gerencia listagem filtrável, visualização de disponibilidade semanal,
 * homologação documental (CRP e Termo de Adesão) e ativação/desligamento conforme RBAC.
 */
export function PaginaColaboradores() {
  const { user, role, session } = useAuth();
  const nomeAtor = user?.nome ?? 'Equipe CACS';

  const {
    colaboradores,
    carregando,
    erroCarregamento,
    feedback,
    alterandoStatus,
    enviandoDocumento,
    baixandoDocumentoId,
    validandoDocumentoId,
    definirFeedback,
    limparFeedback,
    recarregar,
    alterarStatus,
    enviarDocumento,
    alterarValidacaoDocumento,
    baixarDocumento,
  } = useColaboradores({
    nomeAtor,
    modoSimuladoDev: Boolean(session?.isSimulated),
  });

  // Filtros combináveis, ordenação e paginação
  const [busca, definirBusca] = useState('');
  const [filtroStatus, definirFiltroStatus] = useState<FiltroStatusColaborador>('TODOS');
  const [filtroEspecialidade, definirFiltroEspecialidade] = useState<string>('TODAS');
  const [filtroModalidade, definirFiltroModalidade] =
    useState<FiltroModalidadeColaborador>('TODAS');
  const [campoOrdenacao, definirCampoOrdenacao] =
    useState<CampoOrdenacaoColaborador>('nomeCompleto');
  const [direcaoOrdenacao, definirDirecaoOrdenacao] =
    useState<DirecaoOrdenacaoColaborador>('asc');
  const [pagina, definirPagina] = useState(1);
  const [tamanhoPagina, definirTamanhoPagina] = useState<PageSizeOption>(10);

  // Drawer de detalhes e Modal de confirmação de status
  const [colaboradorSelecionadoId, definirColaboradorSelecionadoId] = useState<string | null>(
    null,
  );
  const [acaoStatusPendente, definirAcaoStatusPendente] =
    useState<AcaoAlteracaoStatusColaborador | null>(null);
  const [exportandoPlanilha, definirExportandoPlanilha] = useState(false);

  const especialidadesDisponiveis = useMemo(
    () => extrairEspecialidadesDisponiveis(colaboradores),
    [colaboradores],
  );

  const filtradosEOrdenados = useMemo(() => {
    const filtrados = filtrarColaboradores(colaboradores, {
      busca,
      status: filtroStatus,
      especialidade: filtroEspecialidade,
      modalidade: filtroModalidade,
    });
    return ordenarColaboradores(filtrados, campoOrdenacao, direcaoOrdenacao);
  }, [
    colaboradores,
    busca,
    filtroStatus,
    filtroEspecialidade,
    filtroModalidade,
    campoOrdenacao,
    direcaoOrdenacao,
  ]);

  const totalItens = filtradosEOrdenados.length;
  const tamanhoEfetivo = tamanhoPagina === 'all' ? Math.max(1, totalItens) : tamanhoPagina;
  const paginaSegura = Math.min(pagina, Math.max(1, Math.ceil(totalItens / tamanhoEfetivo)));
  const indiceInicial = (paginaSegura - 1) * tamanhoEfetivo;
  const itensPagina = filtradosEOrdenados.slice(indiceInicial, indiceInicial + tamanhoEfetivo);

  const colaboradorSelecionado = useMemo(
    () =>
      colaboradorSelecionadoId
        ? (colaboradores.find((item) => item.id === colaboradorSelecionadoId) ?? null)
        : null,
    [colaboradorSelecionadoId, colaboradores],
  );

  const permissoesSelecionado = useMemo(
    () => obterPermissoesColaborador(role, user, colaboradorSelecionado),
    [role, user, colaboradorSelecionado],
  );

  const chipsFiltrosAtivos = useMemo<ActiveFilterChip[]>(() => {
    const chips: ActiveFilterChip[] = [];

    if (busca.trim()) {
      chips.push({
        key: 'busca',
        label: `Busca: "${busca.trim()}"`,
        onRemove: () => {
          definirBusca('');
          definirPagina(1);
        },
      });
    }

    if (filtroStatus !== 'TODOS') {
      chips.push({
        key: 'status',
        label: `Status: ${ROTULO_STATUS_COLABORADOR[filtroStatus]}`,
        onRemove: () => {
          definirFiltroStatus('TODOS');
          definirPagina(1);
        },
      });
    }

    if (filtroEspecialidade !== 'TODAS') {
      chips.push({
        key: 'especialidade',
        label: `Especialidade: ${filtroEspecialidade}`,
        onRemove: () => {
          definirFiltroEspecialidade('TODAS');
          definirPagina(1);
        },
      });
    }

    if (filtroModalidade !== 'TODAS') {
      chips.push({
        key: 'modalidade',
        label: `Modalidade: ${ROTULO_MODALIDADE_ATENDIMENTO[filtroModalidade]}`,
        onRemove: () => {
          definirFiltroModalidade('TODAS');
          definirPagina(1);
        },
      });
    }

    return chips;
  }, [busca, filtroStatus, filtroEspecialidade, filtroModalidade]);

  function limparFiltros() {
    definirBusca('');
    definirFiltroStatus('TODOS');
    definirFiltroEspecialidade('TODAS');
    definirFiltroModalidade('TODAS');
    definirPagina(1);
  }

  function lidarOrdenacao(campo: CampoOrdenacaoColaborador) {
    if (campoOrdenacao === campo) {
      definirDirecaoOrdenacao((anterior) => (anterior === 'asc' ? 'desc' : 'asc'));
    } else {
      definirCampoOrdenacao(campo);
      definirDirecaoOrdenacao(campo === 'statusColaborador' ? 'desc' : 'asc');
    }
    definirPagina(1);
  }

  async function exportarPlanilha() {
    if (exportandoPlanilha) return;
    definirExportandoPlanilha(true);
    try {
      await exportTableToExcel(
        montarPlanilhaColaboradores(filtradosEOrdenados),
        'Psicologos_Voluntarios_CACS.xlsx',
      );
      definirFeedback({
        variante: 'info',
        titulo: 'Planilha Excel exportada',
        mensagem:
          'Arquivo Psicologos_Voluntarios_CACS.xlsx gerado com os dados operacionais da visualização atual.',
      });
    } catch {
      definirFeedback({
        variante: 'danger',
        titulo: 'Erro ao exportar planilha',
        mensagem: 'Não foi possível gerar o arquivo Excel (.xlsx). Tente novamente.',
      });
    } finally {
      definirExportandoPlanilha(false);
    }
  }

  async function confirmarAlteracaoStatus(motivo?: string) {
    if (!colaboradorSelecionado || !acaoStatusPendente) return;
    const sucesso = await alterarStatus(colaboradorSelecionado.id, acaoStatusPendente, motivo);
    if (sucesso) {
      definirAcaoStatusPendente(null);
    }
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0 space-y-1">
          <h1 className="text-[26px] font-bold leading-[1.25] tracking-tight text-text-primary sm:text-[28px]">
            Psicólogos Voluntários
          </h1>
          <p className="text-sm text-text-secondary">
            Gestão de cadastro, disponibilidade semanal, conferência documental (CRP e Termo de
            Adesão) e aprovação ou desligamento de profissionais voluntários.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:flex-nowrap">
          <Button
            variant="secondary"
            leftIcon={<DownloadSimple size={18} />}
            loading={exportandoPlanilha}
            disabled={filtradosEOrdenados.length === 0}
            onClick={() => void exportarPlanilha()}
            className="flex-1 sm:flex-none"
          >
            Exportar voluntários
          </Button>
        </div>
      </header>

      {feedback && (
        <Alert variant={feedback.variante} title={feedback.titulo}>
          <div className="flex items-start justify-between gap-3">
            <span>{feedback.mensagem}</span>
            <button
              type="button"
              onClick={limparFeedback}
              aria-label="Dispensar aviso"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded hover:bg-surface-primary/30"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </Alert>
      )}

      {erroCarregamento && (
        <Alert variant="danger" title="Não foi possível carregar os psicólogos voluntários">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{erroCarregamento}</span>
            <Button variant="secondary" size="sm" onClick={() => void recarregar()}>
              Tentar novamente
            </Button>
          </div>
        </Alert>
      )}

      {/* Barra de busca e filtros combináveis */}
      <Card padding="sm" className="space-y-3">
        <div className="flex flex-col items-stretch gap-2.5 xl:flex-row xl:items-center">
          <SearchInput
            value={busca}
            onChange={(evento) => {
              definirBusca(evento.target.value);
              definirPagina(1);
            }}
            placeholder="Buscar por nome ou CRP..."
            aria-label="Buscar psicólogos voluntários por nome ou CRP"
          />

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 xl:flex xl:shrink-0 xl:items-center">
            <FilterSelect
              aria-label="Filtrar por status do voluntário"
              value={filtroStatus}
              onChange={(evento) => {
                definirFiltroStatus(evento.target.value as FiltroStatusColaborador);
                definirPagina(1);
              }}
              options={[
                { value: 'TODOS', label: 'Status: Todos' },
                { value: 'PENDENTE_APROVACAO', label: 'Pendente de aprovação' },
                { value: 'ATIVO', label: 'Ativo' },
                { value: 'INATIVO', label: 'Inativo' },
              ]}
            />

            <FilterSelect
              aria-label="Filtrar por especialidade"
              value={filtroEspecialidade}
              onChange={(evento) => {
                definirFiltroEspecialidade(evento.target.value);
                definirPagina(1);
              }}
              options={[
                { value: 'TODAS', label: 'Especialidade: Todas' },
                ...especialidadesDisponiveis.map((esp) => ({ value: esp, label: esp })),
              ]}
            />

            <FilterSelect
              aria-label="Filtrar por modalidade de atendimento"
              value={filtroModalidade}
              onChange={(evento) => {
                definirFiltroModalidade(evento.target.value as FiltroModalidadeColaborador);
                definirPagina(1);
              }}
              options={[
                { value: 'TODAS', label: 'Modalidade: Todas' },
                { value: 'PRESENCIAL', label: 'Presencial' },
                { value: 'ONLINE', label: 'Online' },
                { value: 'HIBRIDO', label: 'Híbrido' },
              ]}
            />
          </div>
        </div>

        <FilterChipsBar chips={chipsFiltrosAtivos} onClearAll={limparFiltros} />
      </Card>

      {/* Tabela Desktop (>= md) + Cards Mobile (< md) */}
      <Card padding="none" className="overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-border-default bg-surface-secondary px-4 py-2.5 text-xs md:hidden">
          <label htmlFor="colaboradores-mobile-sort" className="font-medium text-text-muted">
            Ordenar por:
          </label>
          <FilterSelect
            id="colaboradores-mobile-sort"
            size="sm"
            value={`${campoOrdenacao}:${direcaoOrdenacao}`}
            onChange={(evento) => {
              const [campo, dir] = evento.target.value.split(':') as [
                CampoOrdenacaoColaborador,
                DirecaoOrdenacaoColaborador,
              ];
              definirCampoOrdenacao(campo);
              definirDirecaoOrdenacao(dir);
              definirPagina(1);
            }}
            options={[
              { value: 'nomeCompleto:asc', label: 'Nome (A–Z)' },
              { value: 'nomeCompleto:desc', label: 'Nome (Z–A)' },
              { value: 'statusColaborador:desc', label: 'Status' },
              { value: 'modalidadeAtendimento:asc', label: 'Modalidade' },
              { value: 'vagasOcupadas:desc', label: 'Vagas ocupadas' },
            ]}
          />
        </div>

        {carregando ? (
          <div
            className="space-y-3 p-4"
            role="status"
            aria-label="Carregando lista de psicólogos voluntários"
          >
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        ) : itensPagina.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<HandHeart size={22} />}
              title="Nenhum psicólogo voluntário encontrado"
              description={
                chipsFiltrosAtivos.length > 0
                  ? 'Não há voluntários correspondentes aos filtros ou termo de busca aplicados.'
                  : 'Ainda não existem psicólogos voluntários cadastrados nesta visualização.'
              }
              action={
                chipsFiltrosAtivos.length > 0 ? (
                  <Button variant="secondary" onClick={limparFiltros}>
                    Limpar filtros
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            <CardsColaboradoresMobile
              itens={itensPagina}
              aoAbrirDetalhes={definirColaboradorSelecionadoId}
            />

            <TabelaColaboradores
              itens={itensPagina}
              campoOrdenacao={campoOrdenacao}
              direcaoOrdenacao={direcaoOrdenacao}
              aoOrdenar={lidarOrdenacao}
              aoAbrirDetalhes={definirColaboradorSelecionadoId}
            />
          </>
        )}

        <Pagination
          totalItems={totalItens}
          page={paginaSegura}
          pageSize={tamanhoPagina}
          itemLabelSingular="voluntário"
          itemLabelPlural="voluntários"
          onPageChange={definirPagina}
          onPageSizeChange={(proximoTamanho) => {
            definirTamanhoPagina(proximoTamanho);
            definirPagina(1);
          }}
        />
      </Card>

      <DrawerDetalhesColaborador
        colaborador={colaboradorSelecionado}
        permissoes={permissoesSelecionado}
        enviandoDocumento={enviandoDocumento}
        baixandoDocumentoId={baixandoDocumentoId}
        validandoDocumentoId={validandoDocumentoId}
        aoFechar={() => definirColaboradorSelecionadoId(null)}
        aoSolicitarAlteracaoStatus={definirAcaoStatusPendente}
        aoEnviarDocumento={enviarDocumento}
        aoBaixarDocumento={baixarDocumento}
        aoAlterarValidacaoDocumento={alterarValidacaoDocumento}
      />

      <ModalConfirmacaoStatus
        aberto={acaoStatusPendente !== null}
        colaborador={colaboradorSelecionado}
        acao={acaoStatusPendente}
        enviando={alterandoStatus}
        aoFechar={() => definirAcaoStatusPendente(null)}
        aoConfirmar={confirmarAlteracaoStatus}
      />
    </section>
  );
}
