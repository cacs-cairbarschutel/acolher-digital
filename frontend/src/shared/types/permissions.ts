import type { Role } from './auth';

export const PERMISSIONS = {
  // Painel inicial
  INICIO_VISUALIZAR: 'inicio.visualizar',

  // Fila de triagem
  FILA_TRIAGEM_VISUALIZAR: 'fila_triagem.visualizar',
  FILA_TRIAGEM_TRIAR_VINCULAR: 'fila_triagem.triar_vincular',
  /** Classificação de urgência/prioridade e parecer clínico — exclusivo da Coordenação Técnica (RF-03 / RN-16) */
  FILA_TRIAGEM_CLASSIFICAR_URGENCIA: 'fila_triagem.classificar_urgencia',

  // Pacientes (separação explícita entre escopo vinculado, global e apenas cadastral)
  PACIENTES_VISUALIZAR_VINCULADOS: 'pacientes.visualizar_vinculados',
  PACIENTES_VISUALIZAR_GLOBAL: 'pacientes.visualizar_global',
  PACIENTES_VISUALIZAR_CADASTRAL: 'pacientes.visualizar_cadastral',
  PACIENTES_CADASTRAR: 'pacientes.cadastrar',

  // Prontuário clínico / PEP (sigilo CFP e LGPD — vedado a perfis administrativos e TI)
  PRONTUARIO_VISUALIZAR_PROPRIOS: 'prontuario.visualizar_proprios',
  PRONTUARIO_VISUALIZAR_SUPERVISAO: 'prontuario.visualizar_supervisao',
  PRONTUARIO_REGISTRAR_EVOLUCAO: 'prontuario.registrar_evolucao',
  PRONTUARIO_GERENCIAR_CICLOS: 'prontuario.gerenciar_ciclos',

  // Agenda
  AGENDA_VISUALIZAR_PROPRIA: 'agenda.visualizar_propria',
  AGENDA_GERENCIAR_PROPRIA: 'agenda.gerenciar_propria',
  AGENDA_VISUALIZAR_GLOBAL: 'agenda.visualizar_global',
  AGENDA_RECEPCAO_CHECKIN: 'agenda.recepcao_checkin',

  // Psicólogos voluntários
  VOLUNTARIOS_VISUALIZAR: 'voluntarios.visualizar',
  VOLUNTARIOS_GERENCIAR: 'voluntarios.gerenciar',
  VOLUNTARIOS_ONBOARDING: 'voluntarios.onboarding',

  // Perfis e gestão de acessos
  PERFIS_VISUALIZAR: 'perfis.visualizar',
  PERFIS_GERENCIAR: 'perfis.gerenciar',
  ACESSOS_VISUALIZAR: 'acessos.visualizar',
  ACESSOS_GERENCIAR: 'acessos.gerenciar',

  // Documentos institucionais e modelos
  DOCUMENTOS_VISUALIZAR: 'documentos.visualizar',
  DOCUMENTOS_GERENCIAR: 'documentos.gerenciar',

  // Configurações do sistema
  CONFIGURACOES_VISUALIZAR: 'configuracoes.visualizar',
  CONFIGURACOES_INFRAESTRUTURA: 'configuracoes.infraestrutura',
  CONFIGURACOES_REGRAS_CLINICAS: 'configuracoes.regras_clinicas',
  CONFIGURACOES_NOTIFICACOES: 'configuracoes.notificacoes',

  // Auditoria
  AUDITORIA_LOGS_TECNICOS: 'auditoria.logs_tecnicos',
  AUDITORIA_LOGS_ACESSO: 'auditoria.logs_acesso',

  // Conta do usuário
  MEU_PERFIL_VISUALIZAR: 'meu_perfil.visualizar',
  MEU_PERFIL_GERENCIAR_DISPONIBILIDADE: 'meu_perfil.gerenciar_disponibilidade',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export type RolePermissionsMatrix = Record<Role, readonly Permission[]>;

export interface AccessRequirement {
  /** Todas as permissões listadas devem estar presentes */
  allOf?: readonly Permission[];
  /** Ao menos uma das permissões listadas deve estar presente */
  anyOf?: readonly Permission[];
  /** Restrição explícita por perfil, quando aplicável */
  roles?: readonly Role[];
}
