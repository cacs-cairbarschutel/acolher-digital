import { Plus, Trash } from '@phosphor-icons/react';
import { useState } from 'react';
import { HOUR_OPTIONS, WEEKDAY_OPTIONS } from '../../../config/cadastros';
import type { AvailabilitySlot, Weekday } from '../../types/schedule';
import { Badge } from './Badge';
import { Button } from './Button';
import { Select } from './Select';

export interface AvailabilitySlotsEditorProps {
  title?: string;
  slots: readonly AvailabilitySlot[];
  onChange: (nextSlots: AvailabilitySlot[]) => void;
}

/**
 * Editor reutilizável de disponibilidade semanal (grade 06h–22h).
 * Compartilhado entre cadastro/edição de pacientes, fila de triagem, voluntários e agenda.
 */
export function AvailabilitySlotsEditor({
  title = 'Disponibilidade semanal (06h às 22h)',
  slots,
  onChange,
}: AvailabilitySlotsEditorProps) {
  const [slotDia, setSlotDia] = useState<Weekday>('Terça');
  const [slotHora, setSlotHora] = useState('14:00');

  function handleAdd() {
    if (slots.some((slot) => slot.dia === slotDia && slot.hora === slotHora)) {
      return;
    }
    onChange([...slots, { dia: slotDia, hora: slotHora }]);
  }

  function handleRemove(target: AvailabilitySlot) {
    onChange(slots.filter((slot) => !(slot.dia === target.dia && slot.hora === target.hora)));
  }

  return (
    <div className="space-y-2.5 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4">
      <p className="text-sm font-semibold text-text-primary">{title}</p>

      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Select
          label="Dia"
          options={WEEKDAY_OPTIONS}
          value={slotDia}
          onChange={(event) => setSlotDia(event.target.value as Weekday)}
        />
        <Select
          label="Horário"
          options={HOUR_OPTIONS}
          value={slotHora}
          onChange={(event) => setSlotHora(event.target.value)}
        />
        <Button variant="secondary" size="md" leftIcon={<Plus size={16} />} onClick={handleAdd}>
          Adicionar
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5 pt-1">
        {slots.map((slot) => (
          <Badge
            key={`${slot.dia}-${slot.hora}`}
            variant="brand"
            className="gap-1.5 pr-1.5 tabular-nums"
          >
            <span>
              {slot.dia} às {slot.hora}
            </span>
            <button
              type="button"
              onClick={() => handleRemove(slot)}
              aria-label={`Remover horário ${slot.dia} às ${slot.hora}`}
              className="inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-surface-primary/40"
            >
              <Trash size={12} aria-hidden="true" />
            </button>
          </Badge>
        ))}
      </div>
    </div>
  );
}
