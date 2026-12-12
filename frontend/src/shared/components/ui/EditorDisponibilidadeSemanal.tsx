import {
  Buildings,
  CalendarBlank,
  Clock,
  Plus,
  Trash,
  VideoCamera,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Badge } from './Badge';
import { Button } from './Button';
import { Select } from './Select';

export type DiaSemanaGrade =
  | 'SEGUNDA'
  | 'TERCA'
  | 'QUARTA'
  | 'QUINTA'
  | 'SEXTA'
  | 'SABADO';

export type ModalidadeGrade = 'PRESENCIAL' | 'ONLINE';

export interface BlocoHorarioGrade {
  id: string;
  diaSemana: DiaSemanaGrade;
  horaInicio: string;
  horaFim: string;
  modalidade: ModalidadeGrade;
}

export interface EditorDisponibilidadeSemanalProps {
  titulo?: string;
  descricao?: string;
  horaInicioPadrao?: string;
  horaFimPadrao?: string;
  modalidadePermitida: 'PRESENCIAL' | 'ONLINE' | 'AMBAS';
  blocos: readonly BlocoHorarioGrade[];
  desabilitado?: boolean;
  erro?: string;
  aoAlterar: (proximosBlocos: BlocoHorarioGrade[]) => void;
}

export const ORDEM_DIAS_SEMANA_GRADE: readonly DiaSemanaGrade[] = [
  'SEGUNDA',
  'TERCA',
  'QUARTA',
  'QUINTA',
  'SEXTA',
  'SABADO',
];

export const ROTULO_DIA_SEMANA_GRADE: Record<DiaSemanaGrade, string> = {
  SEGUNDA: 'Segunda-feira',
  TERCA: 'Terça-feira',
  QUARTA: 'Quarta-feira',
  QUINTA: 'Quinta-feira',
  SEXTA: 'Sexta-feira',
  SABADO: 'Sábado',
};

const OPCOES_DIA = ORDEM_DIAS_SEMANA_GRADE.map((dia) => ({
  value: dia,
  label: ROTULO_DIA_SEMANA_GRADE[dia],
}));

const OPCOES_INICIO = Array.from({ length: 16 }, (_, indice) => {
  const hora = `${String(indice + 6).padStart(2, '0')}:00`;
  return { value: hora, label: hora };
});

const OPCOES_FIM = Array.from({ length: 16 }, (_, indice) => {
  const hora = `${String(indice + 7).padStart(2, '0')}:00`;
  return { value: hora, label: hora };
});

function ordenarBlocosGrade(lista: readonly BlocoHorarioGrade[]): BlocoHorarioGrade[] {
  return [...lista].sort((a, b) => {
    const diffDia =
      ORDEM_DIAS_SEMANA_GRADE.indexOf(a.diaSemana) -
      ORDEM_DIAS_SEMANA_GRADE.indexOf(b.diaSemana);
    if (diffDia !== 0) return diffDia;
    return a.horaInicio.localeCompare(b.horaInicio);
  });
}

export function validarIntervaloDisponibilidade(
  novoBloco: Omit<BlocoHorarioGrade, 'id'>,
  existentes: readonly BlocoHorarioGrade[],
): string | null {
  if (!novoBloco.horaInicio || !novoBloco.horaFim) {
    return 'Selecione os horários de início e término.';
  }

  if (novoBloco.horaFim <= novoBloco.horaInicio) {
    return 'O horário de término deve ser posterior ao horário de início.';
  }

  const sobreposto = existentes.some(
    (item) =>
      item.diaSemana === novoBloco.diaSemana &&
      novoBloco.horaInicio < item.horaFim &&
      novoBloco.horaFim > item.horaInicio,
  );

  if (sobreposto) {
    return 'Este intervalo sobrepõe um horário já adicionado no mesmo dia da semana.';
  }

  return null;
}

/**
 * Editor reutilizável de grade semanal (`DISPONIBILIDADE_HORARIO`) com suporte a
 * restrição de modalidade (ex.: bloqueio de `ONLINE` para menores de até 15 anos — `RN-13`).
 */
export function EditorDisponibilidadeSemanal({
  titulo = 'Dias e horários disponíveis (06h às 22h)',
  descricao = 'Informe os dias e faixas de horário em que você tem disponibilidade para ser atendido(a).',
  horaInicioPadrao = '14:00',
  horaFimPadrao = '15:00',
  modalidadePermitida,
  blocos,
  desabilitado = false,
  erro,
  aoAlterar,
}: EditorDisponibilidadeSemanalProps) {
  const [diaSemana, definirDiaSemana] = useState<DiaSemanaGrade>('TERCA');
  const [horaInicio, definirHoraInicio] = useState(horaInicioPadrao);
  const [horaFim, definirHoraFim] = useState(horaFimPadrao);
  const [modalidade, definirModalidade] = useState<ModalidadeGrade>(
    modalidadePermitida === 'ONLINE' ? 'ONLINE' : 'PRESENCIAL',
  );
  const [erroLocal, definirErroLocal] = useState<string | null>(null);

  useEffect(() => {
    if (modalidadePermitida === 'PRESENCIAL') {
      definirModalidade('PRESENCIAL');
    } else if (modalidadePermitida === 'ONLINE') {
      definirModalidade('ONLINE');
    }
  }, [modalidadePermitida]);

  const opcoesModalidade =
    modalidadePermitida === 'PRESENCIAL'
      ? [{ value: 'PRESENCIAL', label: 'Presencial' }]
      : modalidadePermitida === 'ONLINE'
        ? [{ value: 'ONLINE', label: 'Online' }]
        : [
            { value: 'PRESENCIAL', label: 'Presencial' },
            { value: 'ONLINE', label: 'Online' },
          ];

  function lidarAdicionar() {
    if (desabilitado) return;
    const candidato = { diaSemana, horaInicio, horaFim, modalidade };
    const falha = validarIntervaloDisponibilidade(candidato, blocos);

    if (falha) {
      definirErroLocal(falha);
      return;
    }

    definirErroLocal(null);
    const proximo: BlocoHorarioGrade = {
      ...candidato,
      id: `${diaSemana}-${horaInicio}-${horaFim}-${modalidade}-${Date.now()}`,
    };
    aoAlterar(ordenarBlocosGrade([...blocos, proximo]));
  }

  function lidarRemover(idBloco: string) {
    if (desabilitado) return;
    definirErroLocal(null);
    aoAlterar(blocos.filter((item) => item.id !== idBloco));
  }

  const blocosOrdenados = ordenarBlocosGrade(blocos);

  return (
    <div className="space-y-4 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4">
      <div className="space-y-1">
        <p className="text-sm font-semibold text-text-primary">{titulo}</p>
        <p className="text-xs text-text-secondary">{descricao}</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.85fr_0.85fr_1fr_auto] lg:items-end">
        <Select
          id="grade-dia-semana"
          label="Dia da semana"
          disabled={desabilitado}
          options={OPCOES_DIA}
          value={diaSemana}
          onChange={(evento) => {
            definirDiaSemana(evento.target.value as DiaSemanaGrade);
            definirErroLocal(null);
          }}
        />

        <Select
          id="grade-hora-inicio"
          label="Início"
          disabled={desabilitado}
          options={OPCOES_INICIO}
          value={horaInicio}
          onChange={(evento) => {
            const proximoInicio = evento.target.value;
            definirHoraInicio(proximoInicio);
            if (horaFim <= proximoInicio) {
              const horaNum = Number(proximoInicio.slice(0, 2));
              definirHoraFim(`${String(Math.min(22, horaNum + 1)).padStart(2, '0')}:00`);
            }
            definirErroLocal(null);
          }}
        />

        <Select
          id="grade-hora-fim"
          label="Término"
          disabled={desabilitado}
          options={OPCOES_FIM}
          value={horaFim}
          onChange={(evento) => {
            definirHoraFim(evento.target.value);
            definirErroLocal(null);
          }}
        />

        <Select
          id="grade-modalidade"
          label="Modalidade"
          disabled={desabilitado || opcoesModalidade.length === 1}
          options={opcoesModalidade}
          value={modalidade}
          onChange={(evento) => {
            definirModalidade(evento.target.value as ModalidadeGrade);
            definirErroLocal(null);
          }}
        />

        <Button
          type="button"
          variant="secondary"
          size="md"
          disabled={desabilitado}
          leftIcon={<Plus size={16} />}
          onClick={lidarAdicionar}
          className="w-full lg:w-auto"
        >
          Adicionar
        </Button>
      </div>

      {erroLocal && (
        <p role="alert" className="text-xs font-medium text-danger-fg">
          {erroLocal}
        </p>
      )}

      {erro && !erroLocal && (
        <p role="alert" className="text-xs font-medium text-danger-fg">
          {erro}
        </p>
      )}

      {blocosOrdenados.length === 0 ? (
        <div className="rounded-[var(--radius-control)] border border-dashed border-border-strong bg-surface-primary px-4 py-3 text-xs text-text-muted">
          Nenhum horário adicionado ainda. Escolha o dia, o período e clique em{' '}
          <strong>Adicionar</strong>.
        </div>
      ) : (
        <ul className="space-y-2" aria-label="Horários semanais adicionados">
          {blocosOrdenados.map((bloco) => (
            <li
              key={bloco.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-border-default bg-surface-primary px-3.5 py-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 font-semibold text-text-primary">
                  <CalendarBlank
                    size={15}
                    className="text-brand-blue-interactive"
                    aria-hidden="true"
                  />
                  {ROTULO_DIA_SEMANA_GRADE[bloco.diaSemana]}
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-text-secondary tabular-nums">
                  <Clock size={14} className="text-text-muted" aria-hidden="true" />
                  {bloco.horaInicio} – {bloco.horaFim}
                </span>
                {bloco.modalidade === 'ONLINE' ? (
                  <Badge variant="info" icon={<VideoCamera size={12} aria-hidden="true" />}>
                    Online
                  </Badge>
                ) : (
                  <Badge variant="brand" icon={<Buildings size={12} aria-hidden="true" />}>
                    Presencial
                  </Badge>
                )}
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={desabilitado}
                onClick={() => lidarRemover(bloco.id)}
                aria-label={`Remover horário de ${ROTULO_DIA_SEMANA_GRADE[bloco.diaSemana]} das ${bloco.horaInicio} às ${bloco.horaFim}`}
                className="text-danger-fg hover:bg-danger-bg"
              >
                <Trash size={15} aria-hidden="true" />
                <span>Remover</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
