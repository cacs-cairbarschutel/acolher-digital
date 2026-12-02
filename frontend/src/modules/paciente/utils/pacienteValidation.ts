import { calculateAgeFromBirthDate } from '../../../shared/utils/date';
import { isValidCpfLength, isValidPhoneLength } from '../../../shared/utils/document';
import type { SocialProgramAnswer } from '../types/paciente';

export interface IdentificationValidationInput {
  nome: string;
  cpf: string;
  dataNascimento: string;
  telefone: string;
}

export interface SocioeconomicValidationInput {
  participaProgramaSocial: SocialProgramAnswer;
  qualProgramaSocial: string;
}

export type PatientFieldErrors = Partial<
  Record<'nome' | 'cpf' | 'dataNascimento' | 'telefone' | 'qualProgramaSocial', string>
>;

/**
 * Validadores puros dos dados cadastrais do paciente.
 * Retornam mapa de erros por campo (`fieldErrors`) para exibição inline próxima ao campo (skills.md §7.3 e §8.2).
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
  if (!isValidCpfLength(input.cpf)) {
    fieldErrors.cpf = 'Informe um CPF válido com 11 dígitos (formato 000.000.000-00).';
  }
  const idade = calculateAgeFromBirthDate(input.dataNascimento);
  if (idade === null) {
    fieldErrors.dataNascimento = 'Informe uma data de nascimento válida (DD/MM/AAAA).';
  }
  if (!isValidPhoneLength(input.telefone)) {
    fieldErrors.telefone = 'Informe um telefone/WhatsApp válido com DDD.';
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
