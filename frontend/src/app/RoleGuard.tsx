import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../shared/hooks/useAuth';
import { useRBAC } from '../shared/hooks/useRBAC';
import type { AccessRequirement } from '../shared/types/permissions';

export interface RoleGuardProps {
  access?: AccessRequirement;
  children: ReactNode;
}

/**
 * Protege rotas autenticadas com base na sessão e na matriz RBAC centralizada.
 * - Usuário não autenticado -> redireciona para `/login`.
 * - Usuário autenticado sem autorização explícita -> redireciona para `/403`.
 */
export function RoleGuard({ access, children }: RoleGuardProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const { canAccess } = useRBAC();
  const location = useLocation();

  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-screen items-center justify-center bg-surface-canvas text-sm text-text-secondary"
      >
        Verificando sessão...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!canAccess(access)) {
    return <Navigate to="/403" replace state={{ attemptedPath: location.pathname }} />;
  }

  return <>{children}</>;
}
