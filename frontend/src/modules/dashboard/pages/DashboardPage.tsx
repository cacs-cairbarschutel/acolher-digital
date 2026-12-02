import {
  CheckCircle,
  LockSimple,
  ShieldCheck,
  SlidersHorizontal,
  Stack,
  UserCheck,
} from '@phosphor-icons/react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { NAVIGATION_ITEMS } from '../../../config/navigation';
import { ROLE_LIST } from '../../../config/roles';
import { Can } from '../../../shared/components/auth/Can';
import { Alert } from '../../../shared/components/ui/Alert';
import { Badge } from '../../../shared/components/ui/Badge';
import { Button } from '../../../shared/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../../shared/components/ui/Card';
import { Drawer } from '../../../shared/components/ui/Drawer';
import { EmptyState } from '../../../shared/components/ui/EmptyState';
import { Input } from '../../../shared/components/ui/Input';
import { Select } from '../../../shared/components/ui/Select';
import { Skeleton } from '../../../shared/components/ui/Skeleton';
import { Tabs } from '../../../shared/components/ui/Tabs';
import { useAuth } from '../../../shared/hooks/useAuth';
import { useRBAC } from '../../../shared/hooks/useRBAC';
import { PERMISSIONS } from '../../../shared/types/permissions';

const SELECT_DEMO_OPTIONS = [
  { value: 'light', label: 'Padrão institucional (Light Mode)' },
  { value: 'accessibility', label: 'Navegação por teclado e foco visível' },
  { value: 'rbac', label: 'Matriz RBAC centralizada' },
] as const;

/**
 * Tela inicial mínima para validação da primeira entrega (infraestrutura base).
 * Não substitui nem antecipa o painel operacional completo dos módulos futuros.
 */
export function DashboardPage() {
  const { user, isDevSimulationEnabled, switchDevRole } = useAuth();
  const { role, roleMetadata, permissions, hasClinicalAccess, canAccess } = useRBAC();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sampleInput, setSampleInput] = useState('');
  const [sampleSelect, setSampleSelect] = useState('');
  const [sampleError, setSampleError] = useState<string | undefined>(undefined);

  const allowedRoutesCount = NAVIGATION_ITEMS.filter((item) => canAccess(item.access)).length;
  const blockedRoutes = NAVIGATION_ITEMS.filter((item) => !canAccess(item.access));

  function handleValidateSample() {
    if (!sampleInput.trim()) {
      setSampleError('Preencha o campo de teste para validar o estado de erro acessível.');
      return;
    }
    setSampleError(undefined);
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border-default pb-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">Primeira entrega — Infraestrutura base</Badge>
            {roleMetadata && (
              <Badge variant={roleMetadata.badgeVariant}>{roleMetadata.nome}</Badge>
            )}
          </div>
          <h1 className="mt-2 text-[26px] font-bold leading-[1.25] text-text-primary sm:text-[28px]">
            Início
          </h1>
          <p className="mt-1 max-w-3xl text-sm leading-[1.55] text-text-secondary">
            Base React + Vite + TypeScript alinhada ao Design System AcolherDigital v3.0. Esta tela
            mínima permite validar o AppShell, a Sidebar responsiva, os componentes fundamentais e
            o controle de acesso RBAC antes da migração incremental dos módulos funcionais.
          </p>
        </div>

        <Button
          variant="secondary"
          leftIcon={<SlidersHorizontal size={18} />}
          onClick={() => setDrawerOpen(true)}
        >
          Inspecionar Drawer acessível
        </Button>
      </header>

      {/* Resumo da sessão simulada e escopo de sigilo */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sessão ativa</CardTitle>
            <Badge variant="neutral" icon={<UserCheck size={14} />}>
              {isDevSimulationEnabled ? 'Simulada (DEV)' : 'Sessão'}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-1.5 text-sm">
            <p className="font-semibold text-text-primary">{user?.nome}</p>
            <p className="text-text-secondary">{user?.email}</p>
            {user?.identificadorProfissional && (
              <p className="text-xs text-text-muted tabular-nums">
                {user.identificadorProfissional}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Escopo de sigilo clínico</CardTitle>
            <Badge variant={hasClinicalAccess ? 'success' : 'warning'} icon={<LockSimple size={14} />}>
              {hasClinicalAccess ? 'Acesso clínico autorizado' : 'Sem acesso ao PEP'}
            </Badge>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-[1.5] text-text-secondary">
              {roleMetadata?.restricaoSigilo}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cobertura RBAC da navegação</CardTitle>
            <Badge variant="info" icon={<ShieldCheck size={14} />}>
              <span className="tabular-nums">{permissions.length} permissões</span>
            </Badge>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-text-secondary">
            <p>
              Rotas visíveis na Sidebar:{' '}
              <strong className="font-semibold text-text-primary tabular-nums">
                {allowedRoutesCount} de {NAVIGATION_ITEMS.length}
              </strong>
            </p>
            {blockedRoutes.length > 0 ? (
              <p className="text-xs text-text-muted">
                Teste de bloqueio (RoleGuard → /403):{' '}
                <Link
                  to={blockedRoutes[0].route}
                  className="font-medium text-brand-blue-interactive underline-offset-4 hover:underline"
                >
                  tentar acessar {blockedRoutes[0].label}
                </Link>
              </p>
            ) : (
              <p className="text-xs text-text-muted">Todas as rotas listadas estão acessíveis.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Área exclusiva de desenvolvimento para alternância de perfil (fora da Sidebar) */}
      {import.meta.env.DEV && isDevSimulationEnabled && (
        <Card elevation="flat" className="border-dashed border-border-strong bg-surface-secondary">
          <CardHeader>
            <div>
              <CardTitle className="text-base">
                Área de desenvolvimento — Troca rápida de perfil simulado
              </CardTitle>
              <CardDescription>
                Exibida exclusivamente quando <code className="font-mono text-xs">import.meta.env.DEV</code>{' '}
                está ativo. A Sidebar permanece sem seletor de perfil nem menus expansíveis.
              </CardDescription>
            </div>
            <Badge variant="institutional">Exclusivo DEV</Badge>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {ROLE_LIST.map((item) => {
                const isCurrent = item.id === role;
                return (
                  <Button
                    key={item.id}
                    variant={isCurrent ? 'primary' : 'secondary'}
                    size="sm"
                    aria-pressed={isCurrent}
                    onClick={() => switchDevRole(item.id)}
                  >
                    {item.nome}
                  </Button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Validação interativa dos componentes fundamentais e do componente <Can> */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Validação da infraestrutura de componentes</CardTitle>
            <CardDescription>
              Verificação técnica dos estados interativos, acessibilidade por teclado e renderização
              condicional por permissão.
            </CardDescription>
          </div>
          <Badge variant="neutral" icon={<Stack size={14} />}>
            Design System v3.0
          </Badge>
        </CardHeader>

        <CardContent>
          <Tabs
            ariaLabel="Validação de componentes e RBAC"
            items={[
              {
                id: 'rbac-can',
                label: 'Controle visual (<Can>)',
                content: (
                  <div className="space-y-3">
                    <p className="text-sm text-text-secondary">
                      Os blocos abaixo refletem a matriz RBAC centralizada para o perfil{' '}
                      <strong className="text-text-primary">{roleMetadata?.nome}</strong>:
                    </p>

                    <div className="grid gap-3 md:grid-cols-2">
                      <Can
                        anyOf={[
                          PERMISSIONS.PRONTUARIO_VISUALIZAR_PROPRIOS,
                          PERMISSIONS.PRONTUARIO_VISUALIZAR_SUPERVISAO,
                        ]}
                        fallback={
                          <Alert variant="warning" title="Prontuário clínico (PEP) oculto">
                            Sigilo preservado: o perfil atual não possui permissão no namespace{' '}
                            <code className="font-mono text-xs">prontuario.*</code>.
                          </Alert>
                        }
                      >
                        <Alert variant="success" title="Prontuário clínico (PEP) habilitado">
                          O perfil atual possui permissão de visualização clínica conforme sua
                          atribuição institucional.
                        </Alert>
                      </Can>

                      <Can
                        permission={PERMISSIONS.ACESSOS_GERENCIAR}
                        fallback={
                          <Alert variant="neutral" title="Gestão de Acessos indisponível">
                            Operação restrita ao perfil Administrador de TI.
                          </Alert>
                        }
                      >
                        <Alert variant="info" title="Gestão de Acessos habilitada">
                          O perfil atual possui permissão para administrar acessos e credenciais.
                        </Alert>
                      </Can>
                    </div>
                  </div>
                ),
              },
              {
                id: 'controles',
                label: 'Botões, campos e badges',
                content: (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button variant="primary" size="md">
                        Ação primária
                      </Button>
                      <Button variant="secondary" size="md">
                        Ação secundária
                      </Button>
                      <Button variant="ghost" size="md">
                        Ação terciária
                      </Button>
                      <Button variant="destructive" size="md">
                        Ação destrutiva
                      </Button>
                      <Button variant="institutional" size="md">
                        Destaque institucional
                      </Button>
                      <Button variant="primary" size="md" loading loadingLabel="Salvando...">
                        Salvar
                      </Button>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                      <Input
                        label="Campo de verificação"
                        placeholder="Digite um texto técnico"
                        value={sampleInput}
                        onChange={(event) => {
                          setSampleInput(event.target.value);
                          if (sampleError) setSampleError(undefined);
                        }}
                        error={sampleError}
                        helperText="Validação acessível via aria-invalid e aria-describedby."
                        required
                      />

                      <Input
                        label="Campo somente leitura"
                        value="Valor institucional fixo"
                        readOnly
                        helperText="Diferenciado visualmente do estado desabilitado."
                      />

                      <Select
                        label="Seleção de referência"
                        placeholder="Selecione uma opção"
                        options={SELECT_DEMO_OPTIONS}
                        value={sampleSelect}
                        onChange={(event) => setSampleSelect(event.target.value)}
                        helperText="Label visível obrigatória conforme Seção 8.3."
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="neutral">Neutro</Badge>
                        <Badge variant="info">Informativo</Badge>
                        <Badge variant="success" icon={<CheckCircle size={14} weight="fill" />}>
                          Concluído
                        </Badge>
                        <Badge variant="warning">Pendência</Badge>
                        <Badge variant="danger">Erro</Badge>
                        <Badge variant="brand">Marca</Badge>
                        <Badge variant="institutional">Institucional</Badge>
                      </div>

                      <Button variant="secondary" size="sm" onClick={handleValidateSample}>
                        Validar campo
                      </Button>
                    </div>
                  </div>
                ),
              },
              {
                id: 'feedbacks',
                label: 'Estados de carregamento e vazio',
                content: (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-3 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4">
                      <p className="text-sm font-semibold text-text-primary">
                        Skeleton (carregamento conhecido)
                      </p>
                      <Skeleton className="h-5 w-2/3" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-5/6" />
                    </div>

                    <EmptyState
                      title="Nenhum módulo operacional migrado nesta etapa"
                      description="Os módulos de Triagem, Pacientes, Agenda, Prontuário, Voluntários e Administração serão migrados após aprovação desta base."
                    />
                  </div>
                ),
              },
            ]}
          />
        </CardContent>
      </Card>

      {/* Drawer genérico acessível (Seção 9.2 e 10.3) */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Inspeção de Drawer acessível"
        description="Validação de cabeçalho fixo, corpo rolável, confinamento de foco, fechamento por Esc e restauração de foco."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Fechar
            </Button>
            <Button variant="primary" onClick={() => setDrawerOpen(false)}>
              Confirmar verificação
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-sm leading-[1.6] text-text-secondary">
          <Alert variant="info" title="Padrão de uso do Drawer">
            Conforme a Seção 9.1 do Design System v3.0, drawers são indicados para consultas
            contextuais ou edições de complexidade moderada — não como solução universal para
            fluxos clínicos extensos.
          </Alert>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-text-primary">
              Permissões ativas do perfil ({permissions.length})
            </h3>
            <ul className="space-y-1 rounded-[var(--radius-control)] border border-border-default bg-surface-secondary p-3 font-mono text-xs text-text-secondary">
              {permissions.map((permission) => (
                <li key={permission}>{permission}</li>
              ))}
            </ul>
          </div>
        </div>
      </Drawer>
    </section>
  );
}
