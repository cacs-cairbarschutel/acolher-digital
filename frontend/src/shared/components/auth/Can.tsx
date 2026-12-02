import type { ReactNode } from 'react';
import { useRBAC } from '../../hooks/useRBAC';
import type { Role } from '../../types/auth';
import type { Permission } from '../../types/permissions';

export interface CanProps {
  /** Permissão única exigida */
  permission?: Permission;
  /** Todas as permissões exigidas */
  allOf?: readonly Permission[];
  /** Ao menos uma das permissões exigidas */
  anyOf?: readonly Permission[];
  /** Perfis permitidos */
  roles?: readonly Role[];
  /** Conteúdo alternativo quando o acesso visual não for autorizado */
  fallback?: ReactNode;
  children: ReactNode;
}

/**
 * Componente de controle visual baseado na matriz RBAC centralizada.
 * Atenção: controla apenas a apresentação na interface; a autorização efetiva
 * deve sempre ser validada pelo backend Spring Boot.
 */
export function Can({ permission, allOf, anyOf, roles, fallback = null, children }: CanProps) {
  const { canAccess } = useRBAC();

  const mergedAllOf = permission ? [...(allOf ?? []), permission] : allOf;

  const isAllowed = canAccess({
    allOf: mergedAllOf,
    anyOf,
    roles,
  });

  return isAllowed ? <>{children}</> : <>{fallback}</>;
}
