import { calculateAgeFromBirthDate } from '../../../shared/utils/date';
import {
  isValidCpfDigits,
  isValidEmail,
  isValidPhoneLength,
} from '../../../shared/utils/document';
import type { PatientModality, SocialProgramAnswer } from '../types/paciente';

export interface IdentificationValidationInput {
  nome: string;
  cpf: string;
  dataNascimento: string;
  sexo?: string;
  telefone: string;
  email?: string;
  contatoEmergencia?: {
    nomeParentesco: string;
    telefone: string;
  };
  responsavelLegal?: {
    nome: string;
    cpf?: string;
    telefone: string;
  };
  modalidade?: PatientModality;
}

export interface SocioeconomicValidationInput {
  participaProgramaSocial: SocialProgramAnswer;
  qualProgramaSocial: string;
}

export type PatientFieldErrors = Partial<
  Record<
    | 'nome'
    | 'cpf'
    | 'dataNascimento'
    | 'sexo'
    | 'telefone'
    | 'email'
    | 'emergenciaNomeParentesco'
    | 'emergenciaTelefone'
    | 'qualProgramaSocial'
    | 'responsavelNome'
    | 'responsavelCpf'
    | 'responsavelTelefone'
    | 'modalidade',
    string
  >
>;

/**
 * Validadores puros dos dados cadastrais do paciente.
 * Inclui validação de dígitos verificadores do CPF (Módulo 11) e regra crítica
 * de menoridade <= 15 anos (`RF-04`, `RF-05`, `RN-06`, `RN-13`).
 */
export function validatePatientIdentification(input: IdentificationValidationInput): {
  error: string | null;
  fieldErrors: PatientFieldErrors;
  idade: number | null;
} {
  const fieldErrors: PatientFieldErrors = {};

  if (!input.nome.trim()) {
    fieldErrors.nome = 'Informe o nome completo do paciente.';
  }
  if (!isValidCpfDigits(input.cpf)) {
    fieldErrors.cpf = 'Informe um CPF válido com dígitos verificadores corretos.';
  }
  const idade = calculateAgeFromBirthDate(input.dataNascimento);
  if (idade === null) {
    fieldErrors.dataNascimento = 'Informe uma data de nascimento válida (DD/MM/AAAA).';
  }
  if (!isValidPhoneLength(input.telefone)) {
    fieldErrors.telefone = 'Informe um telefone/WhatsApp válido com DDD.';
  }
  if (input.sexo !== undefined && !input.sexo.trim()) {
    fieldErrors.sexo = 'Selecione uma opção para o campo sexo.';
  }
  if (input.email !== undefined) {
    if (!input.email.trim()) {
      fieldErrors.email =
        'Informe um e-mail para notificações de agendamento e envio de documentos.';
    } else if (!isValidEmail(input.email)) {
      fieldErrors.email = 'Informe um endereço de e-mail válido.';
    }
  }
  if (input.contatoEmergencia !== undefined) {
    if (input.contatoEmergencia.nomeParentesco.trim().length < 3) {
      fieldErrors.emergenciaNomeParentesco =
        'Informe o nome completo e o grau de parentesco do contato de emergência.';
    }
    if (!isValidPhoneLength(input.contatoEmergencia.telefone)) {
      fieldErrors.emergenciaTelefone =
        'Informe um telefone válido com DDD para o contato de emergência.';
    }
  }

  // RN-06 / RF-04 / RF-05 / RN-13: Menores de até 15 anos exigem responsável legal completo e atendimento presencial
  if (idade !== null && idade <= 15) {
    if (!input.responsavelLegal?.nome.trim()) {
      fieldErrors.responsavelNome =
        'Informe o nome completo do responsável legal (obrigatório até 15 anos).';
    }
    if (!isValidCpfDigits(input.responsavelLegal?.cpf ?? '')) {
      fieldErrors.responsavelCpf =
        'Informe um CPF válido para o responsável legal (obrigatório até 15 anos).';
    }
    if (!isValidPhoneLength(input.responsavelLegal?.telefone ?? '')) {
      fieldErrors.responsavelTelefone =
        'Informe um telefone com DDD para o responsável legal (obrigatório até 15 anos).';
    }
    if (input.modalidade && input.modalidade !== 'Presencial') {
      fieldErrors.modalidade =
        'Pacientes com até 15 anos devem ser atendidos exclusivamente na modalidade Presencial (RN-13).';
    }
  }

  const firstError = Object.values(fieldErrors)[0] ?? null;
  return { error: firstError, fieldErrors, idade };
}

export function validatePatientSocioeconomic(input: SocioeconomicValidationInput): {
  error: string | null;
  fieldErrors: PatientFieldErrors;
} {
  const fieldErrors: PatientFieldErrors = {};
  if (input.participaProgramaSocial === 'Sim' && !input.qualProgramaSocial.trim()) {
    fieldErrors.qualProgramaSocial = 'Informe qual programa social o paciente participa.';
  }
  const firstError = Object.values(fieldErrors)[0] ?? null;
  return { error: firstError, fieldErrors };
}
