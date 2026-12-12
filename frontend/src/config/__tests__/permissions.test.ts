import { describe, expect, it } from 'vitest';
import { ROLES } from '../../shared/types/auth';
import { PERMISSIONS } from '../../shared/types/permissions';
import { getNavigationItemByRoute } from '../navigation';
import { getPermissionsForRole, roleHasPermission, roleSatisfiesRequirement } from '../permissions';

describe('Matriz RBAC e sigilo clínico (CFP / LGPD)', () => {
  it('bloqueia totalmente o namespace prontuario.* para ADMIN_TI e COORDENACAO_ADMINISTRATIVA', () => {
    const adminPerms = getPermissionsForRole(ROLES.ADMIN_TI);
    const coordAdminPerms = getPermissionsForRole(ROLES.COORDENACAO_ADMINISTRATIVA);

    expect(adminPerms.some((perm) => perm.startsWith('prontuario.'))).toBe(false);
    expect(coordAdminPerms.some((perm) => perm.startsWith('prontuario.'))).toBe(false);
  });

  it('bloqueia acesso de ADMIN_TI às rotas /pacientes e /fila-triagem', () => {
    const pacientesNav = getNavigationItemByRoute('/pacientes');
    const filaNav = getNavigationItemByRoute('/fila-triagem');

    expect(roleSatisfiesRequirement(ROLES.ADMIN_TI, pacientesNav?.access)).toBe(false);
    expect(roleSatisfiesRequirement(ROLES.ADMIN_TI, filaNav?.access)).toBe(false);
  });

  it('concede visualização apenas de pacientes vinculados e prontuário próprio ao PSICOLOGO_VOLUNTARIO', () => {
    expect(
      roleHasPermission(ROLES.PSICOLOGO_VOLUNTARIO, PERMISSIONS.PACIENTES_VISUALIZAR_VINCULADOS),
    ).toBe(true);
    expect(
      roleHasPermission(ROLES.PSICOLOGO_VOLUNTARIO, PERMISSIONS.PACIENTES_VISUALIZAR_GLOBAL),
    ).toBe(false);
    expect(
      roleHasPermission(ROLES.PSICOLOGO_VOLUNTARIO, PERMISSIONS.PRONTUARIO_REGISTRAR_EVOLUCAO),
    ).toBe(true);
    expect(
      roleHasPermission(ROLES.PSICOLOGO_VOLUNTARIO, PERMISSIONS.PRONTUARIO_GERENCIAR_CICLOS),
    ).toBe(false);
  });

  it('concede gestão de ciclos clínicos e urgência clínica exclusivamente à COORDENACAO_TECNICA', () => {
    expect(
      roleHasPermission(ROLES.COORDENACAO_TECNICA, PERMISSIONS.PRONTUARIO_GERENCIAR_CICLOS),
    ).toBe(true);
    expect(
      roleHasPermission(ROLES.COORDENACAO_ADMINISTRATIVA, PERMISSIONS.PRONTUARIO_GERENCIAR_CICLOS),
    ).toBe(false);
    expect(
      roleHasPermission(ROLES.COORDENACAO_TECNICA, PERMISSIONS.FILA_TRIAGEM_CLASSIFICAR_URGENCIA),
    ).toBe(true);
    expect(
      roleHasPermission(
        ROLES.COORDENACAO_ADMINISTRATIVA,
        PERMISSIONS.FILA_TRIAGEM_CLASSIFICAR_URGENCIA,
      ),
    ).toBe(false);
  });
});
