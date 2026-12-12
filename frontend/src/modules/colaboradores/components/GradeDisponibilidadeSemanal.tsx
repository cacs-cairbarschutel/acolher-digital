import { CalendarBlank, Clock } from '@phosphor-icons/react';
import { Alert } from '../../../shared/components/ui/Alert';
import { SectionHeading } from '../../../shared/components/ui/SectionHeading';
import type { DisponibilidadeHorarioDTO } from '../types/colaborador';
import {
  agruparDisponibilidadePorDia,
  formatarHorarioCurto,
} from '../utils/colaboradores';
import { BadgeModalidadeHorario } from './BadgesColaborador';

export interface GradeDisponibilidadeSemanalProps {
  disponibilidades: readonly DisponibilidadeHorarioDTO[];
  limiteSessoesSemana: number;
  vagasOcupadas: number;
}

export function GradeDisponibilidadeSemanal({
  disponibilidades,
  limiteSessoesSemana,
  vagasOcupadas,
}: GradeDisponibilidadeSemanalProps) {
  const grupos = agruparDisponibilidadePorDia(disponibilidades);
  const vagasDisponiveis = Math.max(0, limiteSessoesSemana - vagasOcupadas);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4 sm:grid-cols-3">
        <div>
          <p className="text-xs font-medium text-text-muted">Limite semanal</p>
          <p className="mt-0.5 text-base font-bold text-text-primary tabular-nums">
            {limiteSessoesSemana} {limiteSessoesSemana === 1 ? 'sessão' : 'sessões'}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-text-muted">Vagas ocupadas</p>
          <p className="mt-0.5 text-base font-bold text-text-primary tabular-nums">
            {vagasOcupadas}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-text-muted">Vagas livres</p>
          <p className="mt-0.5 text-base font-bold text-text-primary tabular-nums">
            {vagasDisponiveis}
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        <SectionHeading>Grade semanal de horários disponíveis</SectionHeading>

        {grupos.length === 0 ? (
          <Alert variant="info" title="Nenhum horário semanal cadastrado">
            Este profissional não possui faixas de disponibilidade ativas cadastradas para
            cruzamento de agenda no momento.
          </Alert>
        ) : (
          <ul className="space-y-2.5">
            {grupos.map((grupo) => (
              <li
                key={grupo.diaSemana}
                className="rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-3.5"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                  <CalendarBlank
                    size={16}
                    className="text-brand-blue-interactive"
                    aria-hidden="true"
                  />
                  <span>{grupo.rotuloDia}</span>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-2">
                  {grupo.horarios.map((faixa) => (
                    <div
                      key={faixa.id}
                      className="inline-flex items-center gap-2 rounded-[var(--radius-control)] border border-border-default bg-surface-primary px-2.5 py-1.5 text-xs"
                    >
                      <span className="inline-flex items-center gap-1 font-semibold text-text-primary tabular-nums">
                        <Clock size={13} className="text-text-muted" aria-hidden="true" />
                        {formatarHorarioCurto(faixa.horaInicio)} –{' '}
                        {formatarHorarioCurto(faixa.horaFim)}
                      </span>
                      <BadgeModalidadeHorario modalidade={faixa.modalidade} />
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
