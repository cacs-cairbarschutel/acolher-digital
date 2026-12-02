import type { SelectOption } from '../shared/components/ui/Select';
import type { Weekday } from '../shared/types/schedule';

/**
 * Constantes canônicas de cadastro, atendimento e grade semanal (06h–22h).
 * Fonte única de verdade compartilhada entre Triagem, Pacientes, Agenda e Voluntários.
 */

export const SEXO_OPTIONS: readonly SelectOption[] = [
  { value: 'Feminino', label: 'Feminino' },
  { value: 'Masculino', label: 'Masculino' },
  { value: 'Outro / Prefiro não informar', label: 'Outro / Prefiro não informar' },
];

export const ESTADO_CIVIL_OPTIONS: readonly SelectOption[] = [
  { value: 'Solteiro(a)', label: 'Solteiro(a)' },
  { value: 'Casado(a)', label: 'Casado(a)' },
  { value: 'União estável', label: 'União estável' },
  { value: 'Divorciado(a)', label: 'Divorciado(a)' },
  { value: 'Viúvo(a)', label: 'Viúvo(a)' },
];

export const ESCOLARIDADE_OPTIONS: readonly SelectOption[] = [
  { value: 'Ensino Fundamental incompleto', label: 'Ensino Fundamental incompleto' },
  { value: 'Ensino Fundamental completo', label: 'Ensino Fundamental completo' },
  { value: 'Ensino Médio incompleto', label: 'Ensino Médio incompleto' },
  { value: 'Ensino Médio completo', label: 'Ensino Médio completo' },
  { value: 'Ensino Técnico completo', label: 'Ensino Técnico completo' },
  { value: 'Superior incompleto', label: 'Superior incompleto' },
  { value: 'Superior completo', label: 'Superior completo' },
  { value: 'Pós-graduação / Especialização', label: 'Pós-graduação / Especialização' },
];

export const TRABALHANDO_OPTIONS: readonly SelectOption[] = [
  { value: 'Sim (CLT)', label: 'Sim (CLT)' },
  { value: 'Sim (autônomo / informal)', label: 'Sim (autônomo / informal)' },
  { value: 'Sim (estágio / temporário)', label: 'Sim (estágio / temporário)' },
  { value: 'Não (desempregado)', label: 'Não (desempregado)' },
  { value: 'Não (estudante)', label: 'Não (estudante)' },
  { value: 'Não (cuidadora familiar / do lar)', label: 'Não (cuidadora familiar / do lar)' },
  { value: 'Não (afastado / aposentado)', label: 'Não (afastado / aposentado)' },
];

export const ORIGIN_OPTIONS: readonly SelectOption[] = [
  { value: 'Inscrição Espontânea (Portal CACS)', label: 'Inscrição Espontânea (Portal CACS)' },
  { value: 'Encaminhamento CRAS', label: 'Encaminhamento CRAS' },
  { value: 'Assistente Social', label: 'Assistente Social' },
];

export const SOCIAL_PROGRAM_OPTIONS: readonly SelectOption[] = [
  { value: 'Não', label: 'Não' },
  { value: 'Sim', label: 'Sim' },
];

export const MODALITY_OPTIONS: readonly SelectOption[] = [
  { value: 'Online', label: 'Online — Teleatendimento' },
  { value: 'Presencial', label: 'Presencial — Polo CACS' },
];

export const PREFERENCE_OPTIONS: readonly SelectOption[] = [
  { value: 'Individual', label: 'Individual' },
  { value: 'Em grupo', label: 'Em grupo' },
  { value: 'Indiferente (Individual ou em grupo)', label: 'Indiferente (Individual ou em grupo)' },
];

export const WEEKDAY_ORDER: readonly Weekday[] = [
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
];

export const WEEKDAY_OPTIONS: ReadonlyArray<{ value: Weekday; label: string }> = [
  { value: 'Segunda', label: 'Segunda-feira' },
  { value: 'Terça', label: 'Terça-feira' },
  { value: 'Quarta', label: 'Quarta-feira' },
  { value: 'Quinta', label: 'Quinta-feira' },
  { value: 'Sexta', label: 'Sexta-feira' },
  { value: 'Sábado', label: 'Sábado' },
];

export const HOUR_OPTIONS: readonly SelectOption[] = Array.from({ length: 17 }, (_, index) => {
  const hour = `${String(index + 6).padStart(2, '0')}:00`;
  return { value: hour, label: hour };
});

export const REGISTRATION_DOCUMENT_TYPE_OPTIONS: readonly SelectOption[] = [
  {
    value: 'termo_responsabilidade',
    label: 'Termo de Consentimento Livre e Esclarecido (TCLE)',
  },
  {
    value: 'comprovante_residencia',
    label: 'Comprovante de Endereço',
  },
  {
    value: 'documento_identidade',
    label: 'Documento de Identidade com Foto (RG/CNH)',
  },
  {
    value: 'laudo_medico',
    label: 'Laudo Médico',
  },
  {
    value: 'encaminhamento_rede',
    label: 'Encaminhamento (CRAS / UBS / Rede Pública)',
  },
  {
    value: 'outro',
    label: 'Outro documento',
  },
];
