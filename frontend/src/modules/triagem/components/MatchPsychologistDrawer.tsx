import { CalendarDots, Check, Clock, MagnifyingGlass } from '@phosphor-icons/react';
import { useEffect, useId, useMemo, useState } from 'react';
import { HOUR_OPTIONS, WEEKDAY_OPTIONS } from '../../../config/cadastros';
import { Alert } from '../../../shared/components/ui/Alert';
import { Badge } from '../../../shared/components/ui/Badge';
import { Button } from '../../../shared/components/ui/Button';
import { Drawer } from '../../../shared/components/ui/Drawer';
import { Input } from '../../../shared/components/ui/Input';
import { DetailField } from '../../../shared/components/ui/SectionHeading';
import { Select } from '../../../shared/components/ui/Select';
import type { Weekday } from '../../../shared/types/schedule';
import { cn } from '../../../shared/utils/cn';
import { formatWeekdayLabel, inferPreferredShift } from '../../../shared/utils/schedule';
import type { MatchConfirmationParams } from '../hooks/useFilaTriagem';
import type { AvailablePsychologist, QueuePatient } from '../types/triagem';
import { getVolunteerFreeSlots, isVolunteerCompatible } from '../utils/triagem';
import { PriorityBadge } from './TriageBadges';

export interface MatchPsychologistDrawerProps {
  patient: QueuePatient | null;
  psychologists: readonly AvailablePsychologist[];
  onClose: () => void;
  onConfirmMatch: (params: MatchConfirmationParams) => void;
}

export function MatchPsychologistDrawer({
  patient,
  psychologists,
  onClose,
  onConfirmMatch,
}: MatchPsychologistDrawerProps) {
  const [search, setSearch] = useState('');
  const [selectedPsychId, setSelectedPsychId] = useState('');
  const [selectedDay, setSelectedDay] = useState<Weekday>('Segunda');
  const [selectedHour, setSelectedHour] = useState('09:00');
  const [tcleChecked, setTcleChecked] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const radioGroupName = useId();
  const tcleCheckboxId = useId();

  const availablePsychologists = useMemo(
    () => psychologists.filter((psych) => psych.ocupadas < psych.limite),
    [psychologists],
  );

  useEffect(() => {
    if (!patient) return;
    setSearch('');
    setTcleChecked(patient.tcleAssinado);
    setValidationError(null);

    const bestMatch =
      availablePsychologists.find((psych) => isVolunteerCompatible(psych, patient)) ??
      availablePsychologists[0] ??
      null;

    if (bestMatch) {
      setSelectedPsychId(bestMatch.id);
      const freeSlots = getVolunteerFreeSlots(bestMatch);
      const matchingSlot =
        freeSlots.find((free) =>
          patient.disponibilidades.some(
            (pref) => pref.dia === free.dia && pref.hora === free.hora,
          ),
        ) ?? freeSlots[0];

      if (matchingSlot) {
        setSelectedDay(matchingSlot.dia);
        setSelectedHour(matchingSlot.hora);
      }
    } else {
      setSelectedPsychId('');
    }
  }, [patient, availablePsychologists]);

  const filteredPsychologists = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return availablePsychologists;
    return availablePsychologists.filter(
      (psych) =>
        psych.nome.toLowerCase().includes(query) ||
        psych.abordagem.toLowerCase().includes(query) ||
        psych.crp.toLowerCase().includes(query),
    );
  }, [availablePsychologists, search]);

  const selectedPsych = useMemo(
    () => psychologists.find((psych) => psych.id === selectedPsychId) ?? null,
    [psychologists, selectedPsychId],
  );

  const freeSlots = useMemo(
    () => (selectedPsych ? getVolunteerFreeSlots(selectedPsych) : []),
    [selectedPsych],
  );

  if (!patient) {
    return null;
  }

  const isMinor = patient.idade <= 15;

  const hasConflict = Boolean(
    selectedPsych?.horariosOcupados.some(
      (slot) => slot.dia === selectedDay && slot.hora === selectedHour,
    ),
  );

  const isOutOfAvailability = Boolean(
    selectedPsych &&
      !hasConflict &&
      !selectedPsych.disponibilidades.some(
        (slot) => slot.dia === selectedDay && slot.hora === selectedHour,
      ),
  );

  const minorOnlineBlocked = Boolean(
    isMinor && selectedPsych && !selectedPsych.modalidades.includes('Presencial'),
  );

  const modalityMismatch = Boolean(
    !minorOnlineBlocked && selectedPsych && !selectedPsych.modalidades.includes(patient.modalidade),
  );

  function handleSelectPsychologist(psych: AvailablePsychologist) {
    setSelectedPsychId(psych.id);
    setValidationError(null);
    const psychFreeSlots = getVolunteerFreeSlots(psych);
    if (psychFreeSlots.length > 0) {
      const preferred =
        psychFreeSlots.find((free) =>
          patient?.disponibilidades.some(
            (pref) => pref.dia === free.dia && pref.hora === free.hora,
          ),
        ) ?? psychFreeSlots[0];
      setSelectedDay(preferred.dia);
      setSelectedHour(preferred.hora);
    }
  }

  function handleSubmit() {
    if (!patient) return;

    if (!patient.tcleAssinado && !tcleChecked) {
      setValidationError(
        'Confirme a homologação do Termo de Consentimento (TCLE) antes de concluir o vínculo.',
      );
      return;
    }

    if (!selectedPsych) {
      setValidationError('Selecione um psicólogo voluntário disponível para confirmar o vínculo.');
      return;
    }

    if (selectedPsych.ocupadas >= selectedPsych.limite) {
      setValidationError('O profissional selecionado já atingiu o limite de vagas simultâneas.');
      return;
    }

    if (minorOnlineBlocked) {
      setValidationError(
        'Pacientes com até 15 anos só podem ser vinculados a psicólogos que atendam presencialmente (RN-13).',
      );
      return;
    }

    if (hasConflict) {
      setValidationError(
        'O horário escolhido já está ocupado na agenda deste profissional. Selecione outro horário livre.',
      );
      return;
    }

    setValidationError(null);
    onConfirmMatch({
      queueId: patient.id,
      psychologistId: selectedPsych.id,
      day: selectedDay,
      hour: selectedHour,
      tcleConfirmed: patient.tcleAssinado || tcleChecked,
    });
    onClose();
  }

  return (
    <Drawer
      open={Boolean(patient)}
      onClose={onClose}
      size="md"
      title="Vincular psicólogo"
      description={`${patient.prontuario} • ${patient.nome}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" leftIcon={<Check size={18} />} onClick={handleSubmit}>
            Confirmar vínculo
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <section className="space-y-3 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-primary">
              <CalendarDots size={16} className="text-brand-blue-interactive" aria-hidden="true" />
              Preferências de horário e atendimento
            </span>
            <PriorityBadge priority={patient.prioridade} urgenciaAguda={patient.urgenciaAguda} />
          </div>

          <dl className="grid gap-2.5 sm:grid-cols-2">
            <DetailField
              label="Turno preferencial"
              value={inferPreferredShift(patient.disponibilidades)}
              density="compact"
            />
            <DetailField
              label="Modalidade"
              value={patient.modalidade}
              density="compact"
              valueClassName="text-brand-blue-interactive"
            />
            <DetailField
              label="Formato"
              value={patient.preferenciaAtendimento}
              density="compact"
            />
            <DetailField
              label="Horários informados"
              value={`${patient.disponibilidades.length} opção(ões)`}
              density="compact"
              tabular
            />
          </dl>

          {patient.disponibilidades.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {patient.disponibilidades.map((slot) => (
                <Badge
                  key={`${slot.dia}-${slot.hora}`}
                  variant="brand"
                  icon={<Clock size={13} />}
                  className="tabular-nums"
                >
                  {formatWeekdayLabel(slot.dia)} às {slot.hora}
                </Badge>
              ))}
            </div>
          )}

          {isMinor && (
            <Alert variant="warning" title="Atendimento presencial obrigatório (RN-13)">
              Este paciente possui {patient.idade} anos (menor de até 15 anos). O vínculo exige um
              psicólogo voluntário com disponibilidade na modalidade <strong>Presencial</strong>.
            </Alert>
          )}

          {patient.limitacao && patient.limitacao.toLowerCase() !== 'nenhuma' && (
            <Alert variant="warning" title="Acessibilidade / limitação">
              {patient.limitacao}
            </Alert>
          )}
        </section>

        {!patient.tcleAssinado && (
          <Alert variant="warning" title="Termo de Consentimento (TCLE) pendente">
            <label
              htmlFor={tcleCheckboxId}
              className="mt-1.5 flex cursor-pointer items-center gap-2.5 text-sm font-medium text-warning-fg"
            >
              <input
                id={tcleCheckboxId}
                type="checkbox"
                checked={tcleChecked}
                onChange={(event) => {
                  setTcleChecked(event.target.checked);
                  if (validationError) setValidationError(null);
                }}
                className="h-4 w-4 rounded border-border-strong accent-brand-blue-interactive"
              />
              <span>Confirmar homologação do TCLE no ato do vínculo</span>
            </label>
          </Alert>
        )}

        <section className="space-y-3 border-t border-border-default pt-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-text-primary">
              Psicólogo voluntário compatível
            </h3>
            <span className="text-xs font-medium text-text-muted tabular-nums">
              {filteredPsychologists.length} disponível(is)
            </span>
          </div>

          <div className="relative">
            <Input
              label="Buscar profissional"
              placeholder="Nome, abordagem teórica ou CRP..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <MagnifyingGlass
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-[38px] text-text-muted"
            />
          </div>

          <div
            role="radiogroup"
            aria-label="Lista de psicólogos disponíveis"
            className="custom-scrollbar max-h-56 space-y-2 overflow-y-auto pr-0.5"
          >
            {filteredPsychologists.map((psych) => {
              const isSelected = psych.id === selectedPsychId;
              const compatible = isVolunteerCompatible(psych, patient);
              const blockedByMinorRule = isMinor && !psych.modalidades.includes('Presencial');
              return (
                <label
                  key={psych.id}
                  className={cn(
                    'flex cursor-pointer flex-col gap-1.5 rounded-[var(--radius-control)] border p-3 transition-colors duration-[150ms]',
                    'focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring',
                    blockedByMinorRule
                      ? 'border-danger-border bg-surface-secondary opacity-70'
                      : isSelected
                        ? 'border-brand-blue-interactive bg-brand-blue-soft/60'
                        : 'border-border-strong bg-surface-primary hover:bg-surface-tertiary',
                  )}
                >
                  <input
                    type="radio"
                    name={radioGroupName}
                    value={psych.id}
                    checked={isSelected}
                    onChange={() => handleSelectPsychologist(psych)}
                    className="sr-only"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-text-primary">{psych.nome}</span>
                    <div className="flex items-center gap-1.5">
                      {blockedByMinorRule ? (
                        <Badge variant="danger">Somente Online (RN-13)</Badge>
                      ) : (
                        compatible && <Badge variant="success">Horário compatível</Badge>
                      )}
                      <Badge variant="neutral" className="tabular-nums">
                        {psych.ocupadas}/{psych.limite} vagas
                      </Badge>
                    </div>
                  </div>
                  <p className="text-xs text-text-secondary">
                    {psych.abordagem} • {psych.modalidades.join(' / ')}
                  </p>
                </label>
              );
            })}

            {filteredPsychologists.length === 0 && (
              <Alert variant="neutral">
                Nenhum psicólogo voluntário disponível corresponde ao filtro informado.
              </Alert>
            )}
          </div>
        </section>

        <section className="space-y-3 border-t border-border-default pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-text-primary">
              Primeira sessão (grade 06h às 22h)
            </h3>
            {selectedPsych && (
              <span className="text-xs font-medium text-brand-blue-interactive">
                {selectedPsych.nome}
              </span>
            )}
          </div>

          {freeSlots.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs text-text-muted">Horários livres do profissional:</p>
              <div className="flex flex-wrap gap-1.5">
                {freeSlots.map((slot) => {
                  const activeSlot = slot.dia === selectedDay && slot.hora === selectedHour;
                  return (
                    <button
                      key={`${slot.dia}-${slot.hora}`}
                      type="button"
                      onClick={() => {
                        setSelectedDay(slot.dia);
                        setSelectedHour(slot.hora);
                        setValidationError(null);
                      }}
                      className={cn(
                        'h-8 rounded-[var(--radius-pill)] border px-3 text-xs font-medium tabular-nums transition-colors',
                        activeSlot
                          ? 'border-brand-blue-interactive bg-brand-blue-interactive text-text-on-brand'
                          : 'border-border-strong bg-surface-primary text-text-primary hover:bg-surface-tertiary',
                      )}
                    >
                      {slot.dia} às {slot.hora}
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
                setValidationError(null);
              }}
            />
            <Select
              label="Horário"
              options={HOUR_OPTIONS}
              value={selectedHour}
              onChange={(event) => {
                setSelectedHour(event.target.value);
                setValidationError(null);
              }}
            />
          </div>

          {minorOnlineBlocked && (
            <Alert variant="danger" title="Vínculo bloqueado — Menor de até 15 anos (RN-13)">
              O profissional selecionado atende apenas na modalidade <strong>Online</strong>.
              Selecione um psicólogo voluntário que atenda presencialmente para concluir o vínculo.
            </Alert>
          )}

          {modalityMismatch && (
            <Alert variant="warning" title="Divergência de modalidade">
              O paciente solicitou atendimento <strong>{patient.modalidade}</strong>, mas o
              profissional selecionado atende apenas em{' '}
              <strong>{selectedPsych?.modalidades.join(', ')}</strong>.
            </Alert>
          )}

          {isOutOfAvailability && (
            <Alert variant="warning" title="Horário fora da disponibilidade padrão">
              O horário selecionado não consta na grade semanal cadastrada do profissional. Confirme
              alinhamento prévio antes de prosseguir.
            </Alert>
          )}

          {hasConflict && (
            <Alert variant="danger" title="Conflito de agenda">
              O profissional já possui atendimento agendado em {selectedDay} às {selectedHour}.
            </Alert>
          )}

          {validationError && <Alert variant="danger">{validationError}</Alert>}
        </section>
      </div>
    </Drawer>
  );
}
