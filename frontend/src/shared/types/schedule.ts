/**
 * Tipos transversais da grade semanal de disponibilidade e agendamentos (06h–22h).
 * Compartilhados entre `paciente`, `triagem`, `usuario` (Voluntários) e `agenda`.
 */

export type Weekday = 'Segunda' | 'Terça' | 'Quarta' | 'Quinta' | 'Sexta' | 'Sábado';

export interface AvailabilitySlot {
  dia: Weekday;
  hora: string;
}

export interface GroupedAvailability {
  dia: Weekday;
  diaLabel: string;
  horarios: string[];
}
