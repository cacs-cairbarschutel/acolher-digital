import { LockKey, PaintBrushBroad, ShieldCheck, UserCircle } from '@phosphor-icons/react';
import { Alert } from '../../../shared/components/ui/Alert';
import { Badge } from '../../../shared/components/ui/Badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../../shared/components/ui/Card';
import { Tabs } from '../../../shared/components/ui/Tabs';
import { useAuth } from '../../../shared/hooks/useAuth';
import { useRBAC } from '../../../shared/hooks/useRBAC';
import { ThemePreferenceSelector } from '../components/ThemePreferenceSelector';

/**
 * Página Meu Perfil (`/meu-perfil`).
 * Hospeda exclusivamente a seção `Preferências de Interface` (Claro / Escuro / Sistema)
 * separada de `Segurança e Conta`, conforme DESIGN_v3.md v3.1 Seção 9.6.1.
 */
export function MeuPerfilPage() {
  const { user, session } = useAuth();
  const { roleMetadata, hasClinicalAccess } = useRBAC();

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border-default pb-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {roleMetadata && (
              <Badge variant={roleMetadata.badgeVariant}>{roleMetadata.nome}</Badge>
            )}
            <Badge variant={hasClinicalAccess ? 'success' : 'neutral'}>
              {hasClinicalAccess ? 'Escopo clínico autorizado' : 'Sem acesso ao PEP'}
            </Badge>
          </div>
          <h1 className="mt-2 text-[26px] font-bold leading-[1.25] text-text-primary sm:text-[28px]">
            Meu Perfil
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-[1.55] text-text-secondary">
            Identificação da conta ativa, preferências individuais de interface e informações de
            segurança do acesso.
          </p>
        </div>
      </header>

      <Tabs
        ariaLabel="Seções do Meu Perfil"
        defaultValue="preferencias"
        items={[
          {
            id: 'dados',
            label: 'Dados da Conta',
            icon: <UserCircle size={18} />,
            content: (
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Identificação institucional</CardTitle>
                    <CardDescription>
                      Dados da sessão ativa. Campos específicos de cada perfil (como grade semanal
                      de disponibilidade do psicólogo voluntário) serão adicionados na migração do
                      módulo completo.
                    </CardDescription>
                  </div>
                </CardHeader>

                <CardContent>
                  <dl className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-[var(--radius-control)] border border-border-default bg-surface-secondary p-3.5">
                      <dt className="text-xs font-medium text-text-muted">Nome</dt>
                      <dd className="mt-1 text-sm font-semibold text-text-primary">
                        {user?.nome ?? '—'}
                      </dd>
                    </div>

                    <div className="rounded-[var(--radius-control)] border border-border-default bg-surface-secondary p-3.5">
                      <dt className="text-xs font-medium text-text-muted">E-mail institucional</dt>
                      <dd className="mt-1 text-sm font-medium text-text-primary">
                        {user?.email ?? '—'}
                      </dd>
                    </div>

                    <div className="rounded-[var(--radius-control)] border border-border-default bg-surface-secondary p-3.5">
                      <dt className="text-xs font-medium text-text-muted">Perfil operacional</dt>
                      <dd className="mt-1 text-sm font-medium text-text-primary">
                        {roleMetadata?.nome ?? '—'}
                      </dd>
                    </div>

                    <div className="rounded-[var(--radius-control)] border border-border-default bg-surface-secondary p-3.5">
                      <dt className="text-xs font-medium text-text-muted">
                        Unidade / Registro profissional
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-text-primary tabular-nums">
                        {user?.identificadorProfissional ?? user?.unidade ?? '—'}
                      </dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>
            ),
          },
          {
            id: 'preferencias',
            label: 'Preferências de Interface',
            icon: <PaintBrushBroad size={18} />,
            content: (
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Preferências de Interface</CardTitle>
                    <CardDescription>
                      Ajuste o conforto visual da aplicação para jornadas clínicas prolongadas.
                      Esta configuração é independente de senha, autenticação e segurança da conta.
                    </CardDescription>
                  </div>
                </CardHeader>

                <CardContent>
                  <ThemePreferenceSelector />
                </CardContent>
              </Card>
            ),
          },
          {
            id: 'seguranca',
            label: 'Segurança e Conta',
            icon: <LockKey size={18} />,
            content: (
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Segurança e sessão</CardTitle>
                    <CardDescription>
                      Estado da autenticação atual e políticas de sigilo aplicáveis ao perfil.
                    </CardDescription>
                  </div>
                  <Badge variant="info" icon={<ShieldCheck size={14} />}>
                    {session?.isSimulated ? 'Sessão simulada (DEV)' : 'Sessão autenticada'}
                  </Badge>
                </CardHeader>

                <CardContent className="space-y-4">
                  <Alert variant="info" title="Alteração de senha e 2FA aguardando backend">
                    Os fluxos reais de troca de senha e autenticação em dois fatores (MFA/2FA)
                    serão ativados após a integração com o Spring Security.
                  </Alert>

                  <div className="rounded-[var(--radius-control)] border border-border-default bg-surface-secondary p-4 text-sm text-text-secondary">
                    <p className="font-semibold text-text-primary">Escopo de sigilo ativo</p>
                    <p className="mt-1 leading-[1.55]">{roleMetadata?.restricaoSigilo}</p>
                  </div>

                  <p className="text-xs text-text-muted">
                    Para alterar entre tema Claro, Escuro ou Sistema, utilize a aba{' '}
                    <strong className="text-text-secondary">Preferências de Interface</strong>.
                  </p>
                </CardContent>
              </Card>
            ),
          },
        ]}
      />
    </section>
  );
}
