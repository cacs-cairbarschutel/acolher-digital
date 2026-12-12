import { Eye, WarningCircle } from '@phosphor-icons/react';
import { Badge } from '../../../shared/components/ui/Badge';
import { Button } from '../../../shared/components/ui/Button';
import type { ColaboradorDTO } from '../types/colaborador';
import { contarPendenciasDocumentais } from '../utils/colaboradores';
import {
  BadgeModalidadeAtendimento,
  BadgeStatusColaborador,
} from './BadgesColaborador';

export interface CardsColaboradoresMobileProps {
  itens: readonly ColaboradorDTO[];
  aoAbrirDetalhes: (idColaborador: string) => void;
}

export function CardsColaboradoresMobile({
  itens,
  aoAbrirDetalhes,
}: CardsColaboradoresMobileProps) {
  return (
    <div className="divide-y divide-border-default md:hidden">
      {itens.map((colaborador) => {
        const pendenciaDocs = contarPendenciasDocumentais(colaborador.documentos);

        return (
          <article key={colaborador.id} className="space-y-3 bg-surface-primary p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold leading-snug text-text-primary">
                  {colaborador.nomeCompleto}
                </h2>
                <p className="mt-0.5 text-xs text-text-muted tabular-nums">
                  {colaborador.numCrp || 'CRP em emissão'} • {colaborador.telefone || 'Sem telefone'}
                </p>
              </div>
              <BadgeStatusColaborador status={colaborador.statusColaborador} />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <BadgeModalidadeAtendimento modalidade={colaborador.modalidadeAtendimento} />
              {pendenciaDocs.pendente && colaborador.statusColaborador !== 'INATIVO' && (
                <Badge variant="warning" icon={<WarningCircle size={12} aria-hidden="true" />}>
                  Docs {pendenciaDocs.obrigatoriosValidados}/{pendenciaDocs.totalObrigatorios}
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 rounded-[var(--radius-control)] border border-border-default bg-surface-secondary p-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="text-text-muted">Especialidade</span>
                <span className="text-right font-medium text-text-primary">
                  {colaborador.especialidade || '—'}
                </span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-text-muted">Público-alvo</span>
                <span className="text-right font-medium text-text-primary">
                  {colaborador.publicoAlvoPreferencial || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-text-muted">Vagas semanais</span>
                <span className="font-semibold text-text-primary tabular-nums">
                  {colaborador.vagasOcupadas}/{colaborador.limiteSessoesSemana}
                </span>
              </div>
            </div>

            <Button
              variant="secondary"
              size="md"
              fullWidth
              leftIcon={<Eye size={16} />}
              onClick={() => aoAbrirDetalhes(colaborador.id)}
              className="min-h-11"
            >
              Abrir detalhes, disponibilidade e documentos
            </Button>
          </article>
        );
      })}
    </div>
  );
}
