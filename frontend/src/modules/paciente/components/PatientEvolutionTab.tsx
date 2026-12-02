import {
  CheckCircle,
  Circle,
  Clock,
  FloppyDisk,
  LockSimple,
  NotePencil,
  Plus,
  WarningCircle,
  XCircle,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Alert } from '../../../shared/components/ui/Alert';
import { Button } from '../../../shared/components/ui/Button';
import { Input } from '../../../shared/components/ui/Input';
import { DetailField } from '../../../shared/components/ui/SectionHeading';
import { Select, type SelectOption } from '../../../shared/components/ui/Select';
import { Textarea } from '../../../shared/components/ui/Textarea';
import { cn } from '../../../shared/utils/cn';
import { formatBirthDateMask, formatBrDate, parseBrDate } from '../../../shared/utils/date';
import type {
  ActivePatient,
  ExtraSessionRequest,
  SaveSessionEvolutionPayload,
  SessionPresence,
} from '../types/paciente';
import { PatientFrequencyTable } from './PatientFrequencyTable';
import { SessionPresenceBadge } from './PatientStatusBadge';

export interface PatientEvolutionTabProps {
  patient: ActivePatient;
  hasClinicalAccess: boolean;
  canManageCycles: boolean;
  extraRequests: readonly ExtraSessionRequest[];
  onSaveSession: (payload: SaveSessionEvolutionPayload) => void;
  onAddExtraSessionDirect: (patientId: string) => void;
  onRequestExtraSession: (patientId: string, justificativa: string) => void;
  onDirtyChange?: (isDirty: boolean) => void;
}

interface EvolutionFieldErrors {
  sessionDate?: string;
  anamnese?: string;
  notes?: string;
}

const PRESENCE_OPTIONS: readonly SelectOption[] = [
  { value: 'Presente', label: 'Presente' },
  { value: 'Falta Justificada', label: 'Falta Justificada' },
  { value: 'Falta Injustificada', label: 'Falta Injustificada' },
];

/**
 * Aba Evolução Clínica (perfis clínicos) ou Frequência (perfil administrativo).
 * - Protege prontuários já finalizados (`Concluído` / `Interrompido`) contra edições silenciosas (skills.md §7.5).
 * - Apresenta validação inline próxima a cada campo obrigatório (skills.md §7.3 e §8.2).
 */
export function PatientEvolutionTab({
  patient,
  hasClinicalAccess,
  canManageCycles,
  extraRequests,
  onSaveSession,
  onAddExtraSessionDirect,
  onRequestExtraSession,
  onDirtyChange,
}: PatientEvolutionTabProps) {
  const isReadOnlyRecord = patient.status !== 'Ativo';
  const defaultSessionNum = Math.min(patient.totalSessoes, patient.sessoesConcluidas + 1);
  const [selectedSession, setSelectedSession] = useState<number>(defaultSessionNum);
  const [sessionDate, setSessionDate] = useState('');
  const [presence, setPresence] = useState<SessionPresence>('Presente');
  const [notes, setNotes] = useState('');
  const [anamnese, setAnamnese] = useState('');
  const [fieldErrors, setFieldErrors] = useState<EvolutionFieldErrors>({});

  // Painel de solicitação de +1 sessão (Psicólogo Voluntário -> Coord. Técnica)
  const [requestPanelOpen, setRequestPanelOpen] = useState(false);
  const [requestJustification, setRequestJustification] = useState('');
  const [requestError, setRequestError] = useState<string | null>(null);

  useEffect(() => {
    const nextNum = isReadOnlyRecord
      ? Math.max(1, patient.historicoSessoes[patient.historicoSessoes.length - 1]?.numero ?? 1)
      : Math.min(patient.totalSessoes, patient.sessoesConcluidas + 1);
    setSelectedSession(nextNum);
    setRequestPanelOpen(false);
    setRequestJustification('');
    setRequestError(null);
  }, [patient.id, patient.totalSessoes, patient.sessoesConcluidas, isReadOnlyRecord, patient.historicoSessoes]);

  const existingRecord = patient.historicoSessoes.find((h) => h.numero === selectedSession);
  const initialDate = existingRecord?.data ?? formatBrDate(new Date());
  const initialPresence: SessionPresence = existingRecord?.presenca ?? 'Presente';
  const initialNotes = existingRecord?.relato ?? '';
  const initialAnamnese =
    selectedSession === 1 ? (existingRecord?.anamnese ?? patient.anamnese ?? '') : '';

  useEffect(() => {
    setSessionDate(initialDate);
    setPresence(initialPresence);
    setNotes(initialNotes);
    setAnamnese(initialAnamnese);
    setFieldErrors({});
  }, [patient.id, selectedSession, initialDate, initialPresence, initialNotes, initialAnamnese]);

  const isDirty =
    hasClinicalAccess &&
    !isReadOnlyRecord &&
    (notes.trim() !== initialNotes.trim() ||
      (selectedSession === 1 && anamnese.trim() !== initialAnamnese.trim()));

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  if (!hasClinicalAccess) {
    return <PatientFrequencyTable patient={patient} />;
  }

  function clearFieldError(field: keyof EvolutionFieldErrors) {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }

  function handleSaveSession() {
    if (isReadOnlyRecord) return;

    const trimmedDate = sessionDate.trim();
    const trimmedNotes = notes.trim();
    const trimmedAnamnese = anamnese.trim();
    const nextErrors: EvolutionFieldErrors = {};

    if (!trimmedDate || !parseBrDate(trimmedDate)) {
      nextErrors.sessionDate = 'Informe uma data válida no formato DD/MM/AAAA.';
    }

    if (selectedSession === 1 && presence === 'Presente' && !trimmedAnamnese) {
      nextErrors.anamnese =
        'Na Sessão 1 com presença confirmada, o registro de anamnese é obrigatório.';
    }

    if (!trimmedNotes) {
      nextErrors.notes = 'Preencha o breve relato da sessão antes de salvar.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    onSaveSession({
      patientId: patient.id,
      numero: selectedSession,
      data: trimmedDate,
      presenca: presence,
      relato: trimmedNotes,
      anamnese: selectedSession === 1 ? trimmedAnamnese : undefined,
    });
  }

  function handleSubmitExtraRequest() {
    if (requestJustification.trim().length < 10) {
      setRequestError(
        'Informe uma justificativa clínica (mínimo de 10 caracteres) para enviar à Coordenação Técnica.',
      );
      return;
    }
    setRequestError(null);
    onRequestExtraSession(patient.id, requestJustification);
    setRequestJustification('');
    setRequestPanelOpen(false);
  }

  const orderedHistory = [...patient.historicoSessoes].sort((a, b) => b.numero - a.numero);

  return (
    <div className="space-y-5">
      {patient.status === 'Concluído' && (
        <Alert variant="success" title="Ciclo concluído — Prontuário em modo somente leitura">
          {patient.altaData && (
            <p>
              Alta registrada por <strong>{patient.altaRegistradaPor}</strong> em{' '}
              <span className="tabular-nums">{patient.altaData}</span>.
            </p>
          )}
          {patient.altaObservacao && <p className="mt-1">{patient.altaObservacao}</p>}
          <p className="mt-1 text-xs">
            Registros de ciclos encerrados não podem ser alterados silenciosamente.
          </p>
        </Alert>
      )}

      {patient.status === 'Interrompido' && (
        <Alert variant="danger" title="Acompanhamento interrompido — Prontuário bloqueado para edição">
          {patient.interrupcaoMotivo && <p className="font-medium">{patient.interrupcaoMotivo}</p>}
          {patient.interrupcaoJustificativa && (
            <p className="mt-1">{patient.interrupcaoJustificativa}</p>
          )}
          {patient.interrupcaoRegistradaPor && (
            <p className="mt-1 text-xs tabular-nums">
              Registrado por {patient.interrupcaoRegistradaPor}
              {patient.interrupcaoData ? ` em ${patient.interrupcaoData}` : ''}
            </p>
          )}
          <p className="mt-1 text-xs">
            Reative o paciente na lista para voltar a registrar novas evoluções clínicas.
          </p>
        </Alert>
      )}

      {/* Resumo clínico e ciclo */}
      <section className="space-y-3 rounded-[var(--radius-card)] border border-info-border bg-info-bg/60 p-4">
        <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-info-fg">
          Queixa principal e ciclo
        </h3>
        <dl className="space-y-2.5">
          <DetailField label="Motivo" value={patient.motivoTerapia} />
          <DetailField
            label="Queixas"
            value={patient.maioresQueixas}
            valueClassName="font-normal text-text-secondary"
          />
          <DetailField
            label="Anamnese inicial"
            value={patient.anamnese || 'Não registrada'}
            valueClassName="font-normal text-text-secondary"
          />
          <DetailField
            label="Ciclo atual"
            value={`${patient.sessoesConcluidas}/${patient.totalSessoes} sessões`}
            tabular
          />
        </dl>
      </section>

      {/* Seletor de sessões do ciclo */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-text-primary">Sessões do ciclo</h3>
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
            <span className="inline-flex items-center gap-1 text-success-fg">
              <CheckCircle size={13} aria-hidden="true" /> Presente
            </span>
            <span className="inline-flex items-center gap-1 text-warning-fg">
              <WarningCircle size={13} aria-hidden="true" /> Falta justificada
            </span>
            <span className="inline-flex items-center gap-1 text-danger-fg">
              <XCircle size={13} aria-hidden="true" /> Falta injustificada
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {Array.from({ length: patient.totalSessoes }, (_, idx) => {
            const num = idx + 1;
            const rec = patient.historicoSessoes.find((h) => h.numero === num);
            const isSelected = num === selectedSession;

            const toneClass = !rec
              ? 'border-border-default bg-surface-secondary text-text-secondary hover:bg-surface-tertiary'
              : rec.presenca === 'Presente'
                ? 'border-success-border bg-success-bg text-success-fg'
                : rec.presenca === 'Falta Justificada'
                  ? 'border-warning-border bg-warning-bg text-warning-fg'
                  : 'border-danger-border bg-danger-bg text-danger-fg';

            const icon = !rec ? (
              <Circle size={13} aria-hidden="true" />
            ) : rec.presenca === 'Presente' ? (
              <CheckCircle size={13} aria-hidden="true" />
            ) : rec.presenca === 'Falta Justificada' ? (
              <WarningCircle size={13} aria-hidden="true" />
            ) : (
              <XCircle size={13} aria-hidden="true" />
            );

            return (
              <button
                key={num}
                type="button"
                onClick={() => setSelectedSession(num)}
                aria-pressed={isSelected}
                className={cn(
                  'inline-flex h-8 items-center gap-1 rounded-[var(--radius-control)] border px-2.5 text-xs transition-colors tabular-nums',
                  toneClass,
                  isSelected
                    ? 'font-semibold ring-2 ring-brand-blue-interactive ring-offset-1 ring-offset-surface-primary'
                    : 'font-medium',
                )}
              >
                {icon}
                <span>Sessão {num}</span>
              </button>
            );
          })}

          {!isReadOnlyRecord && (
            <button
              type="button"
              onClick={() => {
                if (canManageCycles) {
                  onAddExtraSessionDirect(patient.id);
                } else {
                  setRequestPanelOpen((prev) => !prev);
                  setRequestError(null);
                }
              }}
              title={
                canManageCycles
                  ? 'Adicionar +1 sessão ao ciclo'
                  : 'Solicitar acréscimo de +1 sessão à Coordenação Técnica'
              }
              className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-[var(--radius-control)] border border-dashed border-brand-blue-interactive/70 bg-brand-blue-soft/70 px-2.5 text-xs font-semibold text-brand-blue-interactive transition-colors hover:bg-brand-blue-interactive hover:text-text-on-brand"
            >
              <Plus size={14} aria-hidden="true" />
              <span>Adicionar sessão</span>
            </button>
          )}
        </div>

        {requestPanelOpen && !canManageCycles && !isReadOnlyRecord && (
          <div className="space-y-3 rounded-[var(--radius-card)] border border-info-border bg-surface-secondary p-4">
            <h4 className="text-sm font-semibold text-text-primary">
              Solicitar +1 sessão à Coordenação Técnica
            </h4>
            <Textarea
              label="Justificativa clínica"
              required
              rows={3}
              value={requestJustification}
              error={requestError ?? undefined}
              onChange={(event) => {
                setRequestJustification(event.target.value);
                if (requestError) setRequestError(null);
              }}
              placeholder="Descreva brevemente o motivo clínico para a ampliação do ciclo terapêutico..."
            />
            <div className="flex items-center justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setRequestPanelOpen(false)}>
                Cancelar
              </Button>
              <Button variant="primary" size="sm" onClick={handleSubmitExtraRequest}>
                Enviar solicitação
              </Button>
            </div>
          </div>
        )}

        {extraRequests.length > 0 && (
          <Alert variant="warning" title={`Solicitação de +1 sessão (${extraRequests[0].status})`}>
            <div className="flex items-start gap-2">
              <Clock size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p className="text-xs leading-relaxed">
                Justificativa: &ldquo;{extraRequests[0].justificativa}&rdquo;{' '}
                <span className="tabular-nums">({extraRequests[0].createdAt})</span>
              </p>
            </div>
          </Alert>
        )}
      </section>

      {/* Formulário de registro / edição (somente para pacientes Ativos) */}
      {isReadOnlyRecord ? (
        <section className="space-y-3 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4">
          <div className="flex items-center gap-2 border-b border-border-default pb-2.5 text-sm font-semibold text-text-primary">
            <LockSimple size={16} className="text-text-muted" aria-hidden="true" />
            <span className="tabular-nums">Visualização da Sessão {selectedSession} (somente leitura)</span>
          </div>
          {existingRecord ? (
            <dl className="grid gap-2.5 sm:grid-cols-2">
              <DetailField label="Data" value={existingRecord.data} density="compact" tabular />
              <DetailField
                label="Presença"
                value={<SessionPresenceBadge presence={existingRecord.presenca} />}
                density="compact"
              />
              <DetailField
                label="Responsável pelo registro"
                value={existingRecord.autor}
                density="compact"
                fullWidth
              />
              {existingRecord.anamnese && (
                <DetailField
                  label="Anamnese (Sessão 1)"
                  value={existingRecord.anamnese}
                  fullWidth
                  valueClassName="font-normal text-text-secondary"
                />
              )}
              <DetailField
                label="Breve relato"
                value={existingRecord.relato}
                fullWidth
                valueClassName="font-normal text-text-secondary"
              />
            </dl>
          ) : (
            <p className="text-xs text-text-muted">
              Não há registro clínico salvo para a Sessão {selectedSession}.
            </p>
          )}
        </section>
      ) : (
        <section className="space-y-4 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4">
          <div className="border-b border-border-default pb-3">
            <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-text-primary">
              <NotePencil size={17} className="text-brand-blue-interactive" aria-hidden="true" />
              <span className="tabular-nums">
                {existingRecord
                  ? `Editando Sessão ${selectedSession}`
                  : `Registrar Sessão ${selectedSession} de ${patient.totalSessoes}`}
              </span>
            </h3>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Data da sessão"
              required
              inputMode="numeric"
              placeholder="DD/MM/AAAA"
              value={sessionDate}
              error={fieldErrors.sessionDate}
              onChange={(event) => {
                setSessionDate(formatBirthDateMask(event.target.value));
                clearFieldError('sessionDate');
              }}
              className="tabular-nums"
            />
            <Select
              label="Presença"
              options={PRESENCE_OPTIONS}
              value={presence}
              onChange={(event) => {
                setPresence(event.target.value as SessionPresence);
                clearFieldError('anamnese');
              }}
            />
          </div>

          {selectedSession === 1 && (
            <Textarea
              label="Anamnese (Sessão 1)"
              required={presence === 'Presente'}
              rows={4}
              value={anamnese}
              error={fieldErrors.anamnese}
              onChange={(event) => {
                setAnamnese(event.target.value);
                clearFieldError('anamnese');
              }}
              placeholder="Registre a anamnese clínica coletada na 1ª sessão (histórico, demanda, rede de apoio e plano terapêutico)..."
            />
          )}

          <Textarea
            label="Breve relato"
            required
            rows={4}
            value={notes}
            error={fieldErrors.notes}
            onChange={(event) => {
              setNotes(event.target.value);
              clearFieldError('notes');
            }}
            placeholder="Descreva sucintamente a evolução da sessão..."
          />

          <div className="flex justify-end">
            <Button
              variant="primary"
              leftIcon={<FloppyDisk size={16} />}
              onClick={handleSaveSession}
            >
              Salvar Sessão {selectedSession}
            </Button>
          </div>
        </section>
      )}

      {/* Histórico cronológico */}
      <section className="space-y-2.5 border-t border-border-default pt-4">
        <h3 className="text-sm font-semibold text-text-primary">Histórico de evoluções</h3>

        {orderedHistory.length === 0 ? (
          <p className="rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4 text-center text-xs text-text-muted">
            Nenhuma sessão registrada ainda.
          </p>
        ) : (
          <div className="space-y-2">
            {orderedHistory.map((entry) => (
              <button
                key={entry.numero}
                type="button"
                onClick={() => setSelectedSession(entry.numero)}
                className="w-full space-y-1.5 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4 text-left transition-colors hover:bg-surface-tertiary"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-text-primary tabular-nums">
                    Sessão {entry.numero} • {entry.data}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <SessionPresenceBadge presence={entry.presenca} />
                    <span className="text-xs text-text-muted">Por: {entry.autor}</span>
                  </div>
                </div>
                <p className="text-[13px] leading-relaxed text-text-secondary">{entry.relato}</p>
                {entry.anamnese && (
                  <p className="mt-2 border-t border-border-default pt-2 text-xs text-text-muted">
                    <strong className="font-semibold text-text-primary">
                      Anamnese (Sessão 1):
                    </strong>{' '}
                    {entry.anamnese}
                  </p>
                )}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
