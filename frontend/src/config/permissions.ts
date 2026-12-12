import { ROLES, type Role } from '../shared/types/auth';
import {
  PERMISSIONS,
  type AccessRequirement,
  type Permission,
  type RolePermissionsMatrix,
} from '../shared/types/permissions';

/**
 * Matriz RBAC centralizada do AcolherDigital (CACS).
 *
 * Princípio de menor privilégio:
 * - Perfis administrativos (COORDENACAO_ADMINISTRATIVA) e técnicos de TI (ADMIN_TI)
 *   não possuem permissões do namespace `prontuario.*`.
 * - A autorização definitiva será aplicada pelo backend Spring Boot; no front-end,
 *   esta matriz governa apenas navegação, guarda de rotas e exibição de interface.
 */
export const ROLE_PERMISSIONS: RolePermissionsMatrix = {
  [ROLES.ADMIN_TI]: [
    PERMISSIONS.INICIO_VISUALIZAR,
    PERMISSIONS.PERFIS_VISUALIZAR,
    PERMISSIONS.PERFIS_GERENCIAR,
    PERMISSIONS.ACESSOS_VISUALIZAR,
    PERMISSIONS.ACESSOS_GERENCIAR,
    PERMISSIONS.CONFIGURACOES_VISUALIZAR,
    PERMISSIONS.CONFIGURACOES_INFRAESTRUTURA,
    PERMISSIONS.AUDITORIA_LOGS_TECNICOS,
    PERMISSIONS.AUDITORIA_LOGS_ACESSO,
    PERMISSIONS.MEU_PERFIL_VISUALIZAR,
  ],

  [ROLES.PSICOLOGO_VOLUNTARIO]: [
    PERMISSIONS.INICIO_VISUALIZAR,
    PERMISSIONS.PACIENTES_VISUALIZAR_VINCULADOS,
    PERMISSIONS.PRONTUARIO_VISUALIZAR_PROPRIOS,
    PERMISSIONS.PRONTUARIO_REGISTRAR_EVOLUCAO,
    PERMISSIONS.AGENDA_VISUALIZAR_PROPRIA,
    PERMISSIONS.AGENDA_GERENCIAR_PROPRIA,
    PERMISSIONS.DOCUMENTOS_VISUALIZAR,
    PERMISSIONS.MEU_PERFIL_VISUALIZAR,
    PERMISSIONS.MEU_PERFIL_GERENCIAR_DISPONIBILIDADE,
  ],

  [ROLES.COORDENACAO_TECNICA]: [
    PERMISSIONS.INICIO_VISUALIZAR,
    PERMISSIONS.FILA_TRIAGEM_VISUALIZAR,
    PERMISSIONS.FILA_TRIAGEM_TRIAR_VINCULAR,
    PERMISSIONS.FILA_TRIAGEM_CLASSIFICAR_URGENCIA,
    PERMISSIONS.PACIENTES_VISUALIZAR_GLOBAL,
    PERMISSIONS.PRONTUARIO_VISUALIZAR_SUPERVISAO,
    PERMISSIONS.PRONTUARIO_GERENCIAR_CICLOS,
    PERMISSIONS.AGENDA_VISUALIZAR_GLOBAL,
    PERMISSIONS.VOLUNTARIOS_VISUALIZAR,
    PERMISSIONS.VOLUNTARIOS_GERENCIAR,
    PERMISSIONS.PERFIS_VISUALIZAR,
    PERMISSIONS.DOCUMENTOS_VISUALIZAR,
    PERMISSIONS.DOCUMENTOS_GERENCIAR,
    PERMISSIONS.CONFIGURACOES_VISUALIZAR,
    PERMISSIONS.CONFIGURACOES_REGRAS_CLINICAS,
    PERMISSIONS.AUDITORIA_LOGS_ACESSO,
    PERMISSIONS.MEU_PERFIL_VISUALIZAR,
  ],

  [ROLES.COORDENACAO_ADMINISTRATIVA]: [
    PERMISSIONS.INICIO_VISUALIZAR,
    PERMISSIONS.FILA_TRIAGEM_VISUALIZAR,
    // Match, validação documental e gestão operacional da fila (RF-04/RF-05); urgência clínica e PEP seguem bloqueados (RN-01/RN-16).
    PERMISSIONS.FILA_TRIAGEM_TRIAR_VINCULAR,
    PERMISSIONS.PACIENTES_VISUALIZAR_CADASTRAL,
    PERMISSIONS.PACIENTES_CADASTRAR,
    PERMISSIONS.AGENDA_VISUALIZAR_GLOBAL,
    PERMISSIONS.AGENDA_RECEPCAO_CHECKIN,
    PERMISSIONS.VOLUNTARIOS_VISUALIZAR,
    PERMISSIONS.VOLUNTARIOS_ONBOARDING,
    PERMISSIONS.PERFIS_VISUALIZAR,
    PERMISSIONS.DOCUMENTOS_VISUALIZAR,
    PERMISSIONS.DOCUMENTOS_GERENCIAR,
    PERMISSIONS.CONFIGURACOES_VISUALIZAR,
    PERMISSIONS.CONFIGURACOES_NOTIFICACOES,
    PERMISSIONS.AUDITORIA_LOGS_ACESSO,
    PERMISSIONS.MEU_PERFIL_VISUALIZAR,
  ],
};

export function getPermissionsForRole(role: Role): readonly Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function roleHasPermission(role: Role | null, permission: Permission): boolean {
  if (!role) return false;
  return getPermissionsForRole(role).includes(permission);
}

export function roleSatisfiesRequirement(
  role: Role | null,
  requirement?: AccessRequirement,
): boolean {
  if (!role) return false;
  if (!requirement) return true;

  if (requirement.roles && requirement.roles.length > 0 && !requirement.roles.includes(role)) {
    return false;
  }

  const granted = getPermissionsForRole(role);

  if (requirement.allOf && requirement.allOf.length > 0) {
    const hasAll = requirement.allOf.every((perm) => granted.includes(perm));
    if (!hasAll) return false;
  }

  if (requirement.anyOf && requirement.anyOf.length > 0) {
    const hasAny = requirement.anyOf.some((perm) => granted.includes(perm));
    if (!hasAny) return false;
  }

  return true;
}
