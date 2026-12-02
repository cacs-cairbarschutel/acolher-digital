import { ArrowRight, LockKey, ShieldCheck, WarningCircle } from '@phosphor-icons/react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import logoSymbol from '../../../assets/brand/logo-cacs-symbol.png';
import { ROLE_LIST } from '../../../config/roles';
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
import { Input } from '../../../shared/components/ui/Input';
import { useAuth } from '../../../shared/hooks/useAuth';
import type { Role } from '../../../shared/types/auth';
import { resolveSafeRedirectPath } from '../../../shared/utils/navigation';

export function LoginPage() {
  const { isAuthenticated, isDevSimulationEnabled, loginAsDevRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const rawFrom =
    typeof location.state === 'object' && location.state !== null && 'from' in location.state
      ? (location.state as { from?: unknown }).from
      : undefined;
  const fromPath = resolveSafeRedirectPath(rawFrom, '/inicio');

  if (isAuthenticated) {
    return <Navigate to="/inicio" replace />;
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormNotice(
      'A autenticação real com credenciais será ativada após a integração com o backend Spring Boot. Em ambiente de desenvolvimento, utilize o seletor de perfil simulado abaixo.',
    );
  }

  function handleDevLogin(role: Role) {
    if (!isDevSimulationEnabled) return;
    loginAsDevRole(role);
    navigate(fromPath, { replace: true });
  }

  return (
    <div className="flex min-h-dvh flex-col justify-center bg-surface-canvas px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        {/* Assinatura institucional completa (DESIGN_v3 Seção 2.1) */}
        <header className="flex flex-col items-center text-center">
          <img
            src={logoSymbol}
            alt="Símbolo oficial do Complexo Assistencial Cairbar Schutel"
            className="h-16 w-16 object-contain"
          />
          <h1 className="mt-3 text-[26px] font-bold leading-[1.25] tracking-tight text-text-primary sm:text-[28px]">
            AcolherDigital
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Complexo Assistencial Cairbar Schutel (CACS)
          </p>
        </header>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Acesso ao sistema</CardTitle>
              <CardDescription>
                Identifique-se com sua conta institucional para acessar os módulos autorizados ao
                seu perfil.
              </CardDescription>
            </div>
            <Badge variant="neutral" icon={<LockKey size={14} />}>
              Ambiente restrito
            </Badge>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleFormSubmit} className="space-y-4" noValidate>
              <Input
                label="E-mail institucional"
                type="email"
                name="email"
                autoComplete="username"
                placeholder="nome@instituicao.org.br"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />

              <Input
                label="Senha"
                type="password"
                name="password"
                autoComplete="current-password"
                placeholder="Digite sua senha"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />

              {formNotice && (
                <Alert variant="info" title="Integração de autenticação pendente">
                  {formNotice}
                </Alert>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Link
                  to="/recuperar-senha"
                  className="text-sm font-medium text-brand-blue-interactive underline-offset-4 hover:underline"
                >
                  Recuperar acesso
                </Link>

                <Button type="submit" rightIcon={<ArrowRight size={18} />}>
                  Entrar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Seletor exclusivo de desenvolvimento — eliminado do bundle de produção via import.meta.env.DEV */}
        {import.meta.env.DEV && isDevSimulationEnabled && (
          <Card elevation="flat" className="border-dashed border-border-strong bg-surface-secondary">
            <CardHeader>
              <div>
                <CardTitle className="text-base">
                  Simulação de perfis (exclusivo de desenvolvimento)
                </CardTitle>
                <CardDescription>
                  Selecione um dos quatro perfis sintéticos para validar a navegação lateral, o
                  controle RBAC e a proteção de rotas nesta primeira entrega.
                </CardDescription>
              </div>
              <Badge variant="institutional" icon={<ShieldCheck size={14} />}>
                Modo DEV
              </Badge>
            </CardHeader>

            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2">
                {ROLE_LIST.map((roleMeta) => (
                  <button
                    key={roleMeta.id}
                    type="button"
                    onClick={() => handleDevLogin(roleMeta.id)}
                    className="flex flex-col items-start gap-2 rounded-[var(--radius-card)] border border-border-default bg-surface-primary p-4 text-left transition-colors duration-[160ms] hover:border-brand-blue-interactive hover:bg-brand-blue-soft/35"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-text-primary">
                        {roleMeta.nome}
                      </span>
                      <Badge variant={roleMeta.acessoClinico ? 'success' : 'neutral'}>
                        {roleMeta.acessoClinico ? 'Clínico' : 'Sem PEP'}
                      </Badge>
                    </div>
                    <p className="text-xs leading-[1.45] text-text-secondary">
                      {roleMeta.descricao}
                    </p>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {!import.meta.env.DEV && (
          <Alert variant="warning" title="Serviço de autenticação em configuração">
            <span className="inline-flex items-center gap-1.5">
              <WarningCircle size={16} aria-hidden="true" />A autenticação de produção depende da
              integração ativa com o servidor Spring Boot.
            </span>
          </Alert>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
          <span>Sigilo clínico e privacidade em conformidade com CFP e LGPD.</span>
          <Link
            to="/inscricao-acolhimento"
            className="font-medium text-brand-blue-interactive underline-offset-4 hover:underline"
          >
            Inscrição de acolhimento (público)
          </Link>
        </footer>
      </div>
    </div>
  );
}
