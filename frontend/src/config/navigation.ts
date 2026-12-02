import { PERMISSIONS, type AccessRequirement } from '../shared/types/permissions';

export type NavSectionKey = 'atendimento' | 'equipe' | 'sistema' | 'conta';

export type NavIconName =
  | 'House'
  | 'ListNumbers'
  | 'Users'
  | 'CalendarBlank'
  | 'HandHeart'
  | 'ShieldCheck'
  | 'Key'
  | 'Files'
  | 'Gear'
  | 'UserCircle'
  | 'SignOut';

export interface NavigationItem {
  id: string;
  label: string;
  route: string;
  icon: NavIconName;
  section: NavSectionKey;
  description: string;
  access: AccessRequirement;
}

export interface NavigationSectionMeta {
  key: NavSectionKey;
  label: string;
}

export const NAVIGATION_SECTIONS: readonly NavigationSectionMeta[] = [
  { key: 'atendimento', label: 'Atendimento' },
  { key: 'equipe', label: 'Equipe' },
  { key: 'sistema', label: 'Sistema' },
  { key: 'conta', label: 'Conta' },
];

/**
 * Itens oficiais da Sidebar em ordem canônica.
 */
export const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  {
    id: 'inicio',
    label: 'Início',
    route: '/inicio',
    icon: 'House',
    section: 'atendimento',
    description: 'Painel inicial e validação da infraestrutura',
    access: { allOf: [PERMISSIONS.INICIO_VISUALIZAR] },
  },
  {
    id: 'fila-triagem',
    label: 'Fila de Triagem',
    route: '/fila-triagem',
    icon: 'ListNumbers',
    section: 'atendimento',
    description: 'Triagem, priorização validada e vinculação de pacientes',
    access: { allOf: [PERMISSIONS.FILA_TRIAGEM_VISUALIZAR] },
  },
  {
    id: 'pacientes',
    label: 'Pacientes',
    route: '/pacientes',
    icon: 'Users',
    section: 'atendimento',
    description: 'Base de pacientes conforme escopo do perfil ativo',
    access: {
      anyOf: [
        PERMISSIONS.PACIENTES_VISUALIZAR_VINCULADOS,
        PERMISSIONS.PACIENTES_VISUALIZAR_GLOBAL,
        PERMISSIONS.PACIENTES_VISUALIZAR_CADASTRAL,
      ],
    },
  },
  {
    id: 'agenda',
    label: 'Agenda',
    route: '/agenda',
    icon: 'CalendarBlank',
    section: 'atendimento',
    description: 'Grade semanal de atendimentos (06h às 22h)',
    access: {
      anyOf: [PERMISSIONS.AGENDA_VISUALIZAR_PROPRIA, PERMISSIONS.AGENDA_VISUALIZAR_GLOBAL],
    },
  },
  {
    id: 'psicologos-voluntarios',
    label: 'Psicólogos Voluntários',
    route: '/psicologos-voluntarios',
    icon: 'HandHeart',
    section: 'equipe',
    description: 'Gestão, onboarding e homologação de profissionais voluntários',
    access: { allOf: [PERMISSIONS.VOLUNTARIOS_VISUALIZAR] },
  },
  {
    id: 'perfis',
    label: 'Perfis',
    route: '/perfis',
    icon: 'ShieldCheck',
    section: 'equipe',
    description: 'Papéis institucionais e escopos de acesso',
    access: { allOf: [PERMISSIONS.PERFIS_VISUALIZAR] },
  },
  {
    id: 'gestao-acessos',
    label: 'Gestão de Acessos',
    route: '/gestao-acessos',
    icon: 'Key',
    section: 'equipe',
    description: 'Credenciais, matriz granular em drawer e auditoria de acesso',
    access: { allOf: [PERMISSIONS.ACESSOS_VISUALIZAR] },
  },
  {
    id: 'modelos-documentos',
    label: 'Documentos',
    route: '/modelos-documentos',
    icon: 'Files',
    section: 'sistema',
    description: 'Modelos institucionais, termos e documentos de apoio',
    access: { allOf: [PERMISSIONS.DOCUMENTOS_VISUALIZAR] },
  },
  {
    id: 'configuracoes',
    label: 'Configurações',
    route: '/configuracoes',
    icon: 'Gear',
    section: 'sistema',
    description: 'Parâmetros operacionais, clínicos ou de infraestrutura conforme perfil',
    access: { allOf: [PERMISSIONS.CONFIGURACOES_VISUALIZAR] },
  },
  {
    id: 'meu-perfil',
    label: 'Meu Perfil',
    route: '/meu-perfil',
    icon: 'UserCircle',
    section: 'conta',
    description: 'Dados da conta conectada e preferências conforme o perfil',
    access: { allOf: [PERMISSIONS.MEU_PERFIL_VISUALIZAR] },
  },
];

export const LOGOUT_NAVIGATION_ITEM = {
  id: 'sair',
  label: 'Sair',
  icon: 'SignOut' as NavIconName,
  section: 'conta' as NavSectionKey,
} as const;

export function getNavigationItemByRoute(route: string): NavigationItem | undefined {
  return NAVIGATION_ITEMS.find((item) => item.route === route);
}
