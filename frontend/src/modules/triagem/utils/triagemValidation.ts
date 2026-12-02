import type { AvailabilitySlot } from '../../../shared/types/schedule';

export interface DemandValidationInput {
  motivoTerapia: string;
  maioresQueixas: string;
  disponibilidades: readonly AvailabilitySlot[];
}

export type DemandFieldErrors = Partial<
  Record<'motivoTerapia' | 'maioresQueixas' | 'disponibilidades', string>
>;

/**
 * Validador específico da etapa de demanda e disponibilidade no cadastro da Fila de Triagem.
 * Retorna erros por campo para feedback inline (skills.md §7.3 e §8.2).
 */
export function validatePatientDemand(input: DemandValidationInput): {
  error: string | null;
  fieldErrors: DemandFieldErrors;
} {
  const fieldErrors: DemandFieldErrors = {};

  if (!input.motivoTerapia.trim()) {
    fieldErrors.motivoTerapia = 'Informe o principal motivo da busca por acolhimento.';
  }
  if (!input.maioresQueixas.trim()) {
    fieldErrors.maioresQueixas = 'Informe o resumo das queixas relatadas na inscrição.';
  }
  if (input.disponibilidades.length === 0) {
    fieldErrors.disponibilidades = 'Adicione ao menos uma opção de dia e horário disponível.';
  }

  const firstError = Object.values(fieldErrors)[0] ?? null;
  return { error: firstError, fieldErrors };
}
