import { ArrowLeft, Wrench } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import { useRBAC } from '../../hooks/useRBAC';
import { Alert } from '../ui/Alert';
import { Badge } from '../ui/Badge';
import { getButtonClasses } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';

export interface ModulePlaceholderPageProps {
  title: string;
  route: string;
  description: string;
}

/**
 * Estrutura mínima explícita para rotas previstas na navegação inicial
 * que aguardam aprovação para migração incremental dos módulos funcionais.
 */
export function ModulePlaceholderPage({
  title,
  route,
  description,
}: ModulePlaceholderPageProps) {
  const { roleMetadata } = useRBAC();

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border-default pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">Aguardando migração incremental</Badge>
            {roleMetadata && (
              <Badge variant={roleMetadata.badgeVariant}>{roleMetadata.nome}</Badge>
            )}
          </div>
          <h1 className="mt-2 text-[26px] font-bold leading-[1.25] text-text-primary sm:text-[28px]">
            {title}
          </h1>
          <p className="mt-1 text-sm text-text-secondary">{description}</p>
        </div>

        <Link to="/inicio" className={getButtonClasses({ variant: 'secondary' })}>
          <ArrowLeft size={18} aria-hidden="true" />
          <span>Voltar ao início</span>
        </Link>
      </header>

      <Alert variant="info" title="Rota protegida e validada pelo RBAC">
        O acesso à rota <code className="font-mono text-xs">{route}</code> foi autorizado para o
        perfil <strong>{roleMetadata?.nome}</strong> pela matriz RBAC centralizada. O conteúdo
        operacional completo será migrado somente após a aprovação desta primeira entrega.
      </Alert>

      <EmptyState
        icon={<Wrench size={24} />}
        title={`Módulo "${title}" ainda não migrado`}
        description="Esta rota existe para validar a navegação lateral, o AppShell responsivo e o RoleGuard sem antecipar regras ou dados fictícios de módulos futuros."
        action={
          <Link to="/inicio" className={getButtonClasses({ variant: 'primary' })}>
            Ir para validação inicial
          </Link>
        }
      />
    </section>
  );
}
