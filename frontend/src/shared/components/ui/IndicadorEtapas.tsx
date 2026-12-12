import { Check } from '@phosphor-icons/react';
import { cn } from '../../utils/cn';

export interface ItemEtapaWizard<TNumero extends number = number> {
  numero: TNumero;
  titulo: string;
  subtitulo: string;
}

export interface IndicadorEtapasProps<TNumero extends number = number> {
  etapas: readonly ItemEtapaWizard<TNumero>[];
  etapaAtual: TNumero;
  ariaLabel: string;
  desabilitado?: boolean;
  aoSelecionarEtapaAnterior?: (etapaDestino: TNumero) => void;
}

/**
 * Indicador reutilizável de progresso em etapas para formulários multi-step (3 ou 4 etapas).
 * Suporta retorno direto às etapas já concluídas quando `aoSelecionarEtapaAnterior` é informado.
 */
export function IndicadorEtapas<TNumero extends number = number>({
  etapas,
  etapaAtual,
  ariaLabel,
  desabilitado = false,
  aoSelecionarEtapaAnterior,
}: IndicadorEtapasProps<TNumero>) {
  const gridClass =
    etapas.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4';

  return (
    <ol className={cn('grid gap-2', gridClass)} aria-label={ariaLabel}>
      {etapas.map((item) => {
        const ehAtual = item.numero === etapaAtual;
        const concluida = item.numero < etapaAtual;

        const conteudo = (
          <>
            <span
              className={cn(
                'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums',
                ehAtual || concluida
                  ? 'bg-brand-blue-interactive text-text-on-brand'
                  : 'bg-surface-tertiary text-text-muted',
              )}
            >
              {concluida ? <Check size={13} weight="bold" aria-hidden="true" /> : item.numero}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold text-text-primary">
                {item.titulo}
              </span>
              <span className="hidden truncate text-[11px] text-text-muted sm:block">
                {item.subtitulo}
              </span>
            </span>
          </>
        );

        return (
          <li
            key={item.numero}
            aria-current={ehAtual ? 'step' : undefined}
            className={cn(
              'rounded-[var(--radius-control)] border text-left transition-colors',
              ehAtual
                ? 'border-brand-blue-interactive bg-brand-blue-soft/60'
                : 'border-border-default bg-surface-secondary',
            )}
          >
            {concluida && aoSelecionarEtapaAnterior ? (
              <button
                type="button"
                disabled={desabilitado}
                onClick={() => aoSelecionarEtapaAnterior(item.numero)}
                className="flex w-full items-center gap-2 rounded-[var(--radius-control)] px-2.5 py-2 text-left hover:bg-surface-tertiary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus disabled:cursor-not-allowed"
              >
                {conteudo}
              </button>
            ) : (
              <div className="flex items-center gap-2 px-2.5 py-2">{conteudo}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
