export const ROLES = {
  ADMIN_TI: 'ADMIN_TI',
  PSICOLOGO_VOLUNTARIO: 'PSICOLOGO_VOLUNTARIO',
  COORDENACAO_TECNICA: 'COORDENACAO_TECNICA',
  COORDENACAO_ADMINISTRATIVA: 'COORDENACAO_ADMINISTRATIVA',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export type RoleCategory = 'infraestrutura' | 'clinico' | 'tecnico_clinico' | 'administrativo';

export interface User {
  id: string;
  nome: string;
  email: string;
  role: Role;
  identificadorProfissional?: string;
  unidade?: string;
}

export interface Session {
  user: User;
  role: Role;
  isSimulated: boolean;
  startedAt: string;
}

export interface AuthState {
  session: Session | null;
  user: User | null;
  role: Role | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isDevSimulationEnabled: boolean;
}
