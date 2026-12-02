import { ROLES, type Role, type RoleCategory } from '../shared/types/auth';

export interface RoleMetadata {
  id: Role;
  nome: string;
  nomeCurto: string;
  categoria: RoleCategory;
  acessoClinico: boolean;
  descricao: string;
  restricaoSigilo: string;
  rotaInicial: string;
  badgeVariant: 'info' | 'success' | 'brand' | 'warning';
}

/**
 * Definição oficial dos quatro perfis do AcolherDigital (CACS).
 * Alinhada à Matriz de Rastreabilidade RBAC e às diretrizes de sigilo CFP/LGPD.
 */
export const ROLE_METADATA: Record<Role, RoleMetadata> = {
  [ROLES.ADMIN_TI]: {
    id: ROLES.ADMIN_TI,
    nome: 'Administrador de TI',
    nomeCurto: 'Admin de TI',
    categoria: 'infraestrutura',
    acessoClinico: false,
    descricao: 'Governança técnica, gestão de perfis, controle de acessos e configurações de infraestrutura.',
    restricaoSigilo:
      'Sem acesso a fila de triagem, dados de pacientes, prontuários clínicos, agenda, voluntários ou documentos clínicos.',
    rotaInicial: '/inicio',
    badgeVariant: 'info',
  },
  [ROLES.PSICOLOGO_VOLUNTARIO]: {
    id: ROLES.PSICOLOGO_VOLUNTARIO,
    nome: 'Psicólogo Voluntário',
    nomeCurto: 'Psicólogo Voluntário',
    categoria: 'clinico',
    acessoClinico: true,
    descricao:
      'Atendimento clínico individual aos pacientes vinculados, evolução de prontuários próprios, agenda individual e disponibilidade.',
    restricaoSigilo:
      'Acesso restrito exclusivamente aos pacientes vinculados; sem acesso à fila geral, gestão de voluntários, acessos ou métricas globais.',
    rotaInicial: '/inicio',
    badgeVariant: 'success',
  },
  [ROLES.COORDENACAO_TECNICA]: {
    id: ROLES.COORDENACAO_TECNICA,
    nome: 'Coordenação Técnica',
    nomeCurto: 'Coord. Técnica',
    categoria: 'tecnico_clinico',
    acessoClinico: true,
    descricao:
      'Supervisão clínica do acolhimento, triagem e vinculação de pacientes, gestão de ciclos de psicoterapia breve e regras clínicas.',
    restricaoSigilo:
      'Acesso de supervisão clínica; não realiza atendimento individual próprio nem acessa credenciais ou infraestrutura de TI.',
    rotaInicial: '/inicio',
    badgeVariant: 'brand',
  },
  [ROLES.COORDENACAO_ADMINISTRATIVA]: {
    id: ROLES.COORDENACAO_ADMINISTRATIVA,
    nome: 'Coordenação Administrativa',
    nomeCurto: 'Coord. Administrativa',
    categoria: 'administrativo',
    acessoClinico: false,
    descricao:
      'Recepção, cadastro administrativo de pacientes, acompanhamento operacional da fila, onboarding de voluntários e agenda.',
    restricaoSigilo:
      'Sigilo ético ativo: vedado o acesso a evoluções clínicas, anamneses e prontuário eletrônico (PEP).',
    rotaInicial: '/inicio',
    badgeVariant: 'warning',
  },
};

export const ROLE_LIST: readonly RoleMetadata[] = [
  ROLE_METADATA[ROLES.ADMIN_TI],
  ROLE_METADATA[ROLES.PSICOLOGO_VOLUNTARIO],
  ROLE_METADATA[ROLES.COORDENACAO_TECNICA],
  ROLE_METADATA[ROLES.COORDENACAO_ADMINISTRATIVA],
];

export function isValidRole(value: unknown): value is Role {
  return typeof value === 'string' && value in ROLE_METADATA;
}

export function getRoleMetadata(role: Role): RoleMetadata {
  return ROLE_METADATA[role];
}
