import { ROLES, type Role, type User } from '../types/auth';

/**
 * Fixtures exclusivamente sintéticas para simulação de perfis em ambiente de desenvolvimento (DEV).
 *
 * Regras de segurança e privacidade:
 * - Nenhum dado real de paciente, voluntário ou colaborador.
 * - Nenhuma credencial ou senha armazenada no front-end.
 * - Utilização estritamente condicionada a `import.meta.env.DEV`.
 */
export const DEV_MOCK_USERS: Record<Role, User> = {
  [ROLES.ADMIN_TI]: {
    id: 'dev-usr-admin-ti',
    nome: 'Usuário Simulado — TI',
    email: 'admin.ti@dev.acolher.local',
    role: ROLES.ADMIN_TI,
    unidade: 'Governança e Infraestrutura (DEV)',
  },
  [ROLES.PSICOLOGO_VOLUNTARIO]: {
    id: 'dev-usr-psicologo',
    nome: 'Profissional Simulado — Psicologia',
    email: 'psicologia@dev.acolher.local',
    role: ROLES.PSICOLOGO_VOLUNTARIO,
    identificadorProfissional: 'CRP 00/000000 (Simulado)',
    unidade: 'Atendimento Clínico Voluntário (DEV)',
  },
  [ROLES.COORDENACAO_TECNICA]: {
    id: 'dev-usr-coord-tecnica',
    nome: 'Supervisão Simulada — Coord. Técnica',
    email: 'coord.tecnica@dev.acolher.local',
    role: ROLES.COORDENACAO_TECNICA,
    identificadorProfissional: 'CRP 00/000001 (Simulado)',
    unidade: 'Coordenação Técnica (DEV)',
  },
  [ROLES.COORDENACAO_ADMINISTRATIVA]: {
    id: 'dev-usr-coord-admin',
    nome: 'Operação Simulada — Coord. Administrativa',
    email: 'coord.admin@dev.acolher.local',
    role: ROLES.COORDENACAO_ADMINISTRATIVA,
    unidade: 'Coordenação Administrativa (DEV)',
  },
};

export function getDevMockUser(role: Role): User {
  return DEV_MOCK_USERS[role];
}
