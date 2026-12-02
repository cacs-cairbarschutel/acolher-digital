import { ArrowLeft, ShieldWarning } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useRBAC } from '../../hooks/useRBAC';
import { Badge } from '../ui/Badge';
import { getButtonClasses } from '../ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';

/**
 * Página de acesso negado (HTTP 403 / RBAC).
 * Segue DESIGN_v3.md Seção 11.2: informa restrição sem revelar conteúdo protegido
 * ou detalhes internos do recurso solicitado.
 */
export function ForbiddenPage() {
  const { isAuthenticated } = useAuth();
  const { roleMetadata } = useRBAC();

  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface-canvas px-4 py-10">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="flex items-start gap-3">
            <div
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-danger-border bg-danger-bg text-danger-fg"
            >
              <ShieldWarning size={22} weight="fill" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="danger">Código 403</Badge>
                {roleMetadata && <Badge variant="neutral">{roleMetadata.nome}</Badge>}
              </div>
              <CardTitle className="mt-2">Acesso não autorizado</CardTitle>
              <CardDescription>
                Seu perfil operacional atual não possui permissão para visualizar ou operar este
                recurso.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <p className="text-sm leading-[1.6] text-text-secondary">
            Esta restrição aplica as políticas institucionais de controle de acesso (RBAC) e sigilo
            clínico do AcolherDigital. Caso precise de revisão de escopo, solicite avaliação à
            coordenação responsável.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              to={isAuthenticated ? '/inicio' : '/login'}
              className={getButtonClasses({ variant: 'primary' })}
            >
              <ArrowLeft size={18} aria-hidden="true" />
              <span>{isAuthenticated ? 'Voltar para o início' : 'Ir para o login'}</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
