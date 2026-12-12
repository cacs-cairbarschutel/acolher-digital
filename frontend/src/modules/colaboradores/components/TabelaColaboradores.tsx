import {
  CaretDown,
  CaretUp,
  CaretUpDown,
  Eye,
  WarningCircle,
} from '@phosphor-icons/react';
import { Badge } from '../../../shared/components/ui/Badge';
import { Button } from '../../../shared/components/ui/Button';
import type {
  CampoOrdenacaoColaborador,
  ColaboradorDTO,
  DirecaoOrdenacaoColaborador,
} from '../types/colaborador';
import { contarPendenciasDocumentais } from '../utils/colaboradores';
import {
  BadgeModalidadeAtendimento,
  BadgeStatusColaborador,
} from './BadgesColaborador';

export interface TabelaColaboradoresProps {
  itens: readonly ColaboradorDTO[];
  campoOrdenacao: CampoOrdenacaoColaborador;
  direcaoOrdenacao: DirecaoOrdenacaoColaborador;
  aoOrdenar: (campo: CampoOrdenacaoColaborador) => void;
  aoAbrirDetalhes: (idColaborador: string) => void;
}

const COLUNAS_ORDENAVEIS: ReadonlyArray<{
  campo: CampoOrdenacaoColaborador;
  rotulo: string;
}> = [
  { campo: 'nomeCompleto', rotulo: 'Psicólogo voluntário' },
  { campo: 'statusColaborador', rotulo: 'Status' },
  { campo: 'modalidadeAtendimento', rotulo: 'Modalidade' },
  { campo: 'especialidade', rotulo: 'Especialidade' },
  { campo: 'vagasOcupadas', rotulo: 'Vagas / semana' },
];

function IconeOrdenacao({
  campo,
  campoAtivo,
  direcao,
}: {
  campo: CampoOrdenacaoColaborador;
  campoAtivo: CampoOrdenacaoColaborador;
  direcao: DirecaoOrdenacaoColaborador;
}) {
  if (campo !== campoAtivo) {
    return <CaretUpDown size={14} className="text-text-muted" aria-hidden="true" />;
  }
  return direcao === 'asc' ? (
    <CaretUp size={14} className="text-brand-blue-interactive" aria-hidden="true" />
  ) : (
    <CaretDown size={14} className="text-brand-blue-interactive" aria-hidden="true" />
  );
}

export function TabelaColaboradores({
  itens,
  campoOrdenacao,
  direcaoOrdenacao,
  aoOrdenar,
  aoAbrirDetalhes,
}: TabelaColaboradoresProps) {
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-border-default bg-surface-secondary text-xs font-medium text-text-muted select-none">
            {COLUNAS_ORDENAVEIS.map((coluna) => {
              const ariaSort =
                campoOrdenacao === coluna.campo
                  ? direcaoOrdenacao === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : 'none';

              return (
                <th key={coluna.campo} scope="col" aria-sort={ariaSort} className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => aoOrdenar(coluna.campo)}
                    className="-ml-1 inline-flex items-center gap-1.5 rounded px-1 py-0.5 font-medium text-text-muted transition-colors hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
                  >
                    <span>{coluna.rotulo}</span>
                    <IconeOrdenacao
                      campo={coluna.campo}
                      campoAtivo={campoOrdenacao}
                      direcao={direcaoOrdenacao}
                    />
                  </button>
                </th>
              );
            })}
            <th scope="col" className="px-4 py-3 text-right font-medium text-text-muted">
              Ações
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-border-default text-sm">
          {itens.map((colaborador) => {
            const pendenciaDocs = contarPendenciasDocumentais(colaborador.documentos);

            return (
              <tr
                key={colaborador.id}
                className="transition-colors duration-[140ms] hover:bg-surface-secondary"
              >
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => aoAbrirDetalhes(colaborador.id)}
                    className="rounded text-left font-semibold leading-snug text-text-primary transition-colors hover:text-brand-blue-interactive hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
                  >
                    {colaborador.nomeCompleto}
                  </button>
                  <p className="mt-0.5 text-xs text-text-muted tabular-nums">
                    {colaborador.numCrp || 'CRP em emissão'} • {colaborador.telefone || 'Sem telefone'}
                  </p>
                  {pendenciaDocs.pendente && colaborador.statusColaborador !== 'INATIVO' && (
                    <div className="mt-1">
                      <Badge
                        variant="warning"
                        icon={<WarningCircle size={12} aria-hidden="true" />}
                      >
                        Documentação pendente ({pendenciaDocs.obrigatoriosValidados}/
                        {pendenciaDocs.totalObrigatorios})
                      </Badge>
                    </div>
                  )}
                </td>

                <td className="whitespace-nowrap px-4 py-3">
                  <BadgeStatusColaborador status={colaborador.statusColaborador} />
                </td>

                <td className="whitespace-nowrap px-4 py-3">
                  <BadgeModalidadeAtendimento modalidade={colaborador.modalidadeAtendimento} />
                </td>

                <td className="px-4 py-3">
                  <p className="text-[13px] font-medium text-text-primary">
                    {colaborador.especialidade || '—'}
                  </p>
                  {colaborador.publicoAlvoPreferencial && (
                    <p className="mt-0.5 text-xs text-text-muted">
                      Público: {colaborador.publicoAlvoPreferencial}
                    </p>
                  )}
                </td>

                <td className="whitespace-nowrap px-4 py-3 text-[13px] font-medium text-text-primary tabular-nums">
                  {colaborador.vagasOcupadas}/{colaborador.limiteSessoesSemana}
                </td>

                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Eye size={15} />}
                    onClick={() => aoAbrirDetalhes(colaborador.id)}
                  >
                    Detalhes
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
