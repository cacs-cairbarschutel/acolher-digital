import { ArrowLeft, Compass } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Badge } from '../ui/Badge';
import { getButtonClasses } from '../ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';

export function NotFoundPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface-canvas px-4 py-10">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="flex items-start gap-3">
            <div
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-info-border bg-info-bg text-info-fg"
            >
              <Compass size={22} />
            </div>
            <div>
              <Badge variant="neutral">Código 404</Badge>
              <CardTitle className="mt-2">Página não encontrada</CardTitle>
              <CardDescription>
                O endereço informado não corresponde a uma rota disponível no AcolherDigital.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <p className="text-sm leading-[1.6] text-text-secondary">
            Verifique o endereço digitado ou retorne à navegação principal do sistema.
          </p>

          <div className="pt-1">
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
