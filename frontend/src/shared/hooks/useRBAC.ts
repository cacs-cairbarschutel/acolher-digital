import { useCallback, useMemo } from 'react';
import { roleHasPermission, roleSatisfiesRequirement } from '../../config/permissions';
import { getRoleMetadata } from '../../config/roles';
import type { AccessRequirement, Permission } from '../types/permissions';
import { useAuth } from './useAuth';

export function useRBAC() {
  const { role, permissions, isAuthenticated } = useAuth();

  const roleMetadata = useMemo(() => (role ? getRoleMetadata(role) : null), [role]);

  const hasPermission = useCallback(
    (permission: Permission) => roleHasPermission(role, permission),
    [role],
  );

  const hasAnyPermission = useCallback(
    (required: readonly Permission[]) =>
      role !== null && required.some((permission) => roleHasPermission(role, permission)),
    [role],
  );

  const hasAllPermissions = useCallback(
    (required: readonly Permission[]) =>
      role !== null && required.every((permission) => roleHasPermission(role, permission)),
    [role],
  );

  const canAccess = useCallback(
    (requirement?: AccessRequirement) => roleSatisfiesRequirement(role, requirement),
    [role],
  );

  return {
    role,
    roleMetadata,
    permissions,
    isAuthenticated,
    hasClinicalAccess: roleMetadata?.acessoClinico ?? false,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canAccess,
  };
}
