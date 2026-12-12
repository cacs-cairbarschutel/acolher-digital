import { ArrowsClockwise } from '@phosphor-icons/react';
import { useEffect, useMemo, useState } from 'react';
import { HOUR_OPTIONS, WEEKDAY_OPTIONS } from '../../../config/cadastros';
import { Alert } from '../../../shared/components/ui/Alert';
import { Badge } from '../../../shared/components/ui/Badge';
import { Button } from '../../../shared/components/ui/Button';
import { Drawer } from '../../../shared/components/ui/Drawer';
import { SearchInput } from '../../../shared/components/ui/SearchInput';
import { DetailField } from '../../../shared/components/ui/SectionHeading';
import { Select } from '../../../shared/components/ui/Select';
import { Textarea } from '../../../shared/components/ui/Textarea';
import type { Weekday } from '../../../shared/types/schedule';
import { cn } from '../../../shared/utils/cn';
import type {
  ActivePatient,
  PatientPsychologistOption,
  ReassignPatientPayload,
} from '../types/paciente';
import {
  findScheduleConflict,
  getPsychologistFreeSlots,
  getPsychologistOccupiedCount,
  parseFixedScheduleSlot,
} from '../utils/pacientes';
import { PatientStatusBadge } from './PatientStatusBadge';

export interface ReassignPatientDrawerProps {
  patient: ActivePatient | null;
  allPatients: readonly ActivePatient[];
  psychologists: readonly PatientPsychologistOption[];
  onClose: () => void;
  onConfirmReassign: (payload: ReassignPatientPayload) => string | null;
}

/**
 * Drawer de remanejamento de psicólogo voluntário e/ou ajuste de horário fixo semanal.
 */
export function ReassignPatientDrawer({
  patient,
  allPatients,
  psychologists,
  onClose,
  onConfirmReassign,
}: ReassignPatientDrawerProps) {
  const [search, setSearch] = useState('');
  const [selectedPsychName, setSelectedPsychName] = useState('');
  const [selectedDay, setSelectedDay] = useState<Weekday>('Segunda');
  const [selectedHour, setSelectedHour] = useState('14:00');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!patient) return;
    const currentSlot = parseFixedScheduleSlot(patient);
    setSearch('');
    setSelectedPsychName(patient.psicologo);
    setSelectedDay(currentSlot.dia);
    setSelectedHour(currentSlot.hora);
    setReason('');
    setError(null);
  }, [patient]);

  const filteredPsychologists = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = psychologists.filter((psych) => {
      if (!query) return true;
      return (
        psych.nome.toLowerCase().includes(query) ||
        psych.crp.toLowerCase().includes(query) ||
        psych.abordagem.toLowerCase().includes(query)
      );
    });

    return [...list].sort((a, b) => {
      const aCur = patient && a.nome === patient.psicologo ? -1 : 0;
      const bCur = patient && b.nome === patient.psicologo ? -1 : 0;
      if (aCur !== bCur) return aCur - bCur;
      return a.nome.localeCompare(b.nome, 'pt-BR');
    });
  }, [psychologists, search, patient]);

  const selectedPsych = useMemo(
    () => psychologists.find((item) => item.nome === selectedPsychName) ?? null,
    [psychologists, selectedPsychName],
  );

  const freeSlots = useMemo(() => {
    if (!selectedPsych || !patient) return [];
    return getPsychologistFreeSlots(selectedPsych, allPatients, patient.id);
  }, [selectedPsych, allPatients, patient]);

  if (!patient) {
    return null;
  }

  const isMinor = patient.idade <= 15;

  const conflict = selectedPsychName
    ? findScheduleConflict(allPatients, selectedPsychName, selectedDay, selectedHour, patient.id)
    : null;

  function handleConfirm() {
    if (!patient) return;
    const prevSlot = parseFixedScheduleSlot(patient);
    const unchanged =
      selectedPsychName === patient.psicologo &&
      selectedDay === prevSlot.dia &&
      selectedHour === prevSlot.hora;

    if (unchanged) {
      setError('Altere o psicólogo atribuído ou o horário fixo antes de confirmar.');
      return;
    }

    const validationError = onConfirmReassign({
      patientId: patient.id,
      psicologo: selectedPsychName,
      dia: selectedDay,
      hora: selectedHour,
      motivo: reason.trim() || undefined,
    });

    if (validationError) {
      setError(validationError);
      return;
    }

    onClose();
  }

  return (
    <Drawer
      open={Boolean(patient)}
      onClose={onClose}
      size="md"
      title="Remanejar psicólogo e horário"
      description={
        <div className="flex flex-col gap-1">
          <span className="font-semibold text-text-primary">
            {patient.prontuario} • {patient.nome}
          </span>
          <div className="pt-0.5">
            <PatientStatusBadge status={patient.status} />
          </div>
        </div>
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            leftIcon={<ArrowsClockwise size={16} />}
            onClick={handleConfirm}
          >
            Confirmar remanejamento
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <section className="rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4">
          <dl className="grid gap-2.5 sm:grid-cols-2">
            <DetailField label="Psicólogo atual" value={patient.psicologo} density="compact" />
            <DetailField
              label="Agenda fixa atual"
              value={patient.diaHorario}
              density="compact"
              tabular
            />
          </dl>
        </section>

        {isMinor && (
          <Alert variant="warning" title="Atendimento presencial obrigatório (RN-13)">
            Este paciente possui {patient.idade} anos (menor de até 15 anos). Apenas psicólogos
            voluntários com atendimento <strong>Presencial</strong> podem assumir o acompanhamento.
          </Alert>
        )}

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-text-primary">
              Selecionar psicólogo responsável
            </h3>
            <span className="text-xs text-text-muted tabular-nums">
              {filteredPsychologists.length} profissional(is)
            </span>
          </div>

          <SearchInput
            size="sm"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Filtrar por nome, CRP ou abordagem..."
            aria-label="Filtrar psicólogos para remanejamento"
          />

          <div className="space-y-2">
            {filteredPsychologists.map((psych) => {
              const isCurrent = psych.nome === patient.psicologo;
              const occupied = getPsychologistOccupiedCount(allPatients, psych.nome, patient.id);
              const freeCount = Math.max(0, psych.limite - occupied);
              const isFull = !isCurrent && freeCount === 0;
              const isMinorIncompatible = isMinor && !psych.modalidades.includes('Presencial');
              const isDisabled = isFull || isMinorIncompatible;
              const isSelected = selectedPsychName === psych.nome;
              const slotConflict = findScheduleConflict(
                allPatients,
                psych.nome,
                selectedDay,
                selectedHour,
                patient.id,
              );

              return (
                <button
                  key={psych.id}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    setSelectedPsychName(psych.nome);
                    setError(null);
                  }}
                  className={cn(
                    'w-full rounded-[var(--radius-card)] border px-3.5 py-2.5 text-left transition-colors',
                    isDisabled
                      ? 'cursor-not-allowed border-border-default bg-surface-secondary opacity-60'
                      : isSelected
                        ? 'border-2 border-brand-blue-interactive bg-brand-blue-soft/60'
                        : 'border-border-default bg-surface-primary hover:bg-surface-secondary',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-text-primary">
                        {psych.nome}{' '}
                        <span className="font-normal text-text-muted tabular-nums">
                          • {psych.crp}
                        </span>
                      </p>
                      <p className="mt-0.5 truncate text-xs text-text-secondary">
                        {psych.abordagem} • {psych.modalidades.join(' / ')}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-xs font-semibold text-brand-blue-interactive tabular-nums">
                        {isCurrent
                          ? 'Psicólogo atual'
                          : isFull
                            ? '0 vagas'
                            : `${freeCount} ${freeCount === 1 ? 'vaga livre' : 'vagas livres'}`}
                      </span>
                      {isMinorIncompatible ? (
                        <Badge variant="danger">Somente Online (RN-13)</Badge>
                      ) : (
                        <Badge variant={slotConflict ? 'danger' : 'success'}>
                          {slotConflict ? 'Choque de horário' : 'Horário livre'}
                        </Badge>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-3 border-t border-border-default pt-4">
          <h3 className="text-sm font-semibold text-text-primary">Dia e horário fixo semanal</h3>

          {freeSlots.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs text-text-muted">Horários sugeridos na grade do profissional:</p>
              <div className="flex flex-wrap gap-1.5">
                {freeSlots.map((slot) => {
                  const active = slot.dia === selectedDay && slot.hora === selectedHour;
                  return (
                    <button
                      key={`${slot.dia}-${slot.hora}`}
                      type="button"
                      onClick={() => {
                        setSelectedDay(slot.dia);
                        setSelectedHour(slot.hora);
                        setError(null);
                      }}
                      className={cn(
                        'h-8 rounded-[var(--radius-control)] border px-2.5 text-xs tabular-nums transition-colors',
                        active
                          ? 'border-brand-blue-interactive bg-brand-blue-interactive font-semibold text-text-on-brand'
                          : 'border-border-default bg-surface-secondary font-medium text-text-primary hover:border-brand-blue-interactive hover:bg-brand-blue-soft',
                      )}
                    >
                      {slot.dia} {slot.hora}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Dia da semana"
              options={WEEKDAY_OPTIONS}
              value={selectedDay}
              onChange={(event) => {
                setSelectedDay(event.target.value as Weekday);
                if (error) setError(null);
              }}
            />
            <Select
              label="Horário fixo"
              options={HOUR_OPTIONS}
              value={selectedHour}
              onChange={(event) => {
                setSelectedHour(event.target.value);
                if (error) setError(null);
              }}
            />
          </div>

          {conflict && (
            <Alert variant="danger" title="Choque de horário detectado">
              {selectedPsychName} já atende <strong>{conflict.nome}</strong> em{' '}
              <span className="tabular-nums">
                {selectedDay} às {selectedHour}
              </span>
              . Selecione outro horário ou profissional.
            </Alert>
          )}

          <Textarea
            label="Motivo do remanejamento (opcional)"
            rows={2}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Ex.: Ajuste de compatibilidade de horário ou encerramento de ciclo do voluntário..."
          />

          {error && <Alert variant="danger">{error}</Alert>}
        </section>
      </div>
    </Drawer>
  );
}
