import { CheckCircle, Circle } from '@phosphor-icons/react';
import { cn } from '../../../shared/utils/cn';
import type { AvaliacaoForcaSenha } from '../types/autenticacao';

export interface IndicadorRequisitosSenhaProps {
  avaliacao: AvaliacaoForcaSenha;
}

const COR_ROTULO_NIVEL: Record<AvaliacaoForcaSenha['nivel'], string> = {
  VAZIA: 'text-text-muted',
  FRACA: 'text-danger-fg',
  MEDIA: 'text-warning-fg',
  FORTE: 'text-success-fg',
};

const COR_BARRA_NIVEL: Record<AvaliacaoForcaSenha['nivel'], string> = {
  VAZIA: 'bg-border-default',
  FRACA: 'bg-danger-solid-bg',
  MEDIA: 'bg-warning-icon',
  FORTE: 'bg-success-icon',
};

export function IndicadorRequisitosSenha({ avaliacao }: IndicadorRequisitosSenhaProps) {
  return (
    <section
      aria-label="Requisitos mínimos de segurança da senha"
      className="rounded-[var(--radius-control)] border border-border-default bg-surface-secondary px-4 py-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-text-primary">
          Requisitos mínimos da senha
        </span>
        <span
          aria-live="polite"
          className={cn('text-xs font-semibold tabular-nums', COR_ROTULO_NIVEL[avaliacao.nivel])}
        >
          {avaliacao.rotuloNivel} ({avaliacao.quantidadeAtendida}/{avaliacao.totalRequisitos})
        </span>
      </div>

      {/* Barra segmentada meramente complementar ao texto explícito (WCAG 1.4.1) */}
      <div className="mt-2.5 grid grid-cols-5 gap-1.5" aria-hidden="true">
        {avaliacao.requisitos.map((requisito, indice) => (
          <div
            key={requisito.id}
            className={cn(
              'h-1.5 rounded-full transition-colors duration-[150ms]',
              indice < avaliacao.quantidadeAtendida
                ? COR_BARRA_NIVEL[avaliacao.nivel]
                : 'bg-border-default',
            )}
          />
        ))}
      </div>

      <ul className="mt-3 space-y-1.5">
        {avaliacao.requisitos.map((requisito) => (
          <li
            key={requisito.id}
            className={cn(
              'flex items-center gap-2 text-xs leading-[1.4]',
              requisito.atendido ? 'text-success-fg font-medium' : 'text-text-secondary',
            )}
          >
            {requisito.atendido ? (
              <CheckCircle
                size={15}
                weight="fill"
                className="shrink-0 text-success-icon"
                aria-hidden="true"
              />
            ) : (
              <Circle
                size={15}
                className="shrink-0 text-text-muted"
                aria-hidden="true"
              />
            )}
            <span>
              {requisito.rotulo}
              <span className="sr-only">
                {requisito.atendido ? ' (atendido)' : ' (pendente)'}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
