import { WEEKDAY_ORDER } from '../../config/cadastros';
import type { AvailabilitySlot, GroupedAvailability, Weekday } from '../types/schedule';

/**
 * Formata o nome canônico de um dia da semana (ex.: "Terça" -> "Terça-feira", "Sábado" -> "Sábado").
 */
export function formatWeekdayLabel(day: Weekday): string {
  return day === 'Sábado' ? 'Sábado' : `${day}-feira`;
}

/**
 * Agrupa e ordena horários disponíveis por dia da semana na ordem canônica (Segunda a Sábado).
 */
export function groupAvailabilityByWeekday(
  slots: readonly AvailabilitySlot[],
): GroupedAvailability[] {
  const byDay = new Map<Weekday, Set<string>>();

  for (const slot of slots) {
    if (!byDay.has(slot.dia)) {
      byDay.set(slot.dia, new Set<string>());
    }
    byDay.get(slot.dia)?.add(slot.hora);
  }

  return WEEKDAY_ORDER.filter((day) => byDay.has(day)).map((day) => ({
    dia: day,
    diaLabel: formatWeekdayLabel(day),
    horarios: Array.from(byDay.get(day) ?? []).sort((a, b) => a.localeCompare(b)),
  }));
}

/**
 * Infere o turno preferencial a partir dos horários informados na grade 06h–22h.
 */
export function inferPreferredShift(slots: readonly AvailabilitySlot[]): string {
  if (slots.length === 0) return 'Não informado';
  if (slots.some((slot) => slot.dia === 'Sábado')) return 'Sábados';
  const firstHour = Number.parseInt(slots[0].hora.split(':')[0] ?? '14', 10);
  if (firstHour < 12) return 'Manhã (06h–12h)';
  if (firstHour < 18) return 'Tarde (12h–18h)';
  return 'Noturno (18h–22h)';
}
