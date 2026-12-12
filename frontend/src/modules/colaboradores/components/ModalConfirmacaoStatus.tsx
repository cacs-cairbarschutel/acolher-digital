import { Warning, X } from '@phosphor-icons/react';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Alert } from '../../../shared/components/ui/Alert';
import { Button } from '../../../shared/components/ui/Button';
import { Textarea } from '../../../shared/components/ui/Textarea';
import type {
  AcaoAlteracaoStatusColaborador,
  ColaboradorDTO,
} from '../types/colaborador';
import { contarPendenciasDocumentais } from '../utils/colaboradores';

export interface ModalConfirmacaoStatusProps {
  aberto: boolean;
  colaborador: ColaboradorDTO | null;
  acao: AcaoAlteracaoStatusColaborador | null;
  enviando: boolean;
  aoFechar: () => void;
  aoConfirmar: (motivo?: string) => Promise<void>;
}

const CONFIG_MODAL: Record<
  AcaoAlteracaoStatusColaborador,
  {
    titulo: string;
    rotuloConfirmar: string;
    rotuloCarregando: string;
    varianteBotao: 'primary' | 'destructive';
  }
> = {
  APROVAR: {
    titulo: 'Aprovar cadastro de voluntário',
    rotuloConfirmar: 'Aprovar e ativar',
    rotuloCarregando: 'Aprovando...',
    varianteBotao: 'primary',
  },
  ATIVAR: {
    titulo: 'Reativar psicólogo voluntário',
    rotuloConfirmar: 'Confirmar reativação',
    rotuloCarregando: 'Reativando...',
    varianteBotao: 'primary',
  },
  INATIVAR: {
    titulo: 'Confirmar inativação e desligamento',
    rotuloConfirmar: 'Confirmar desligamento',
    rotuloCarregando: 'Desligando...',
    varianteBotao: 'destructive',
  },
};

export function ModalConfirmacaoStatus({
  aberto,
  colaborador,
  acao,
  enviando,
  aoFechar,
  aoConfirmar,
}: ModalConfirmacaoStatusProps) {
  const [motivo, definirMotivo] = useState('');
  const idTitulo = useId();
  const idDescricao = useId();
  const botaoCancelarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    definirMotivo('');

    const frame = window.requestAnimationFrame(() => {
      botaoCancelarRef.current?.focus();
    });

    function lidarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape' && !enviando) {
        evento.stopPropagation();
        aoFechar();
      }
    }

    document.addEventListener('keydown', lidarTecla);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', lidarTecla);
    };
  }, [aberto, enviando, aoFechar]);

  if (!aberto || !colaborador || !acao) {
    return null;
  }

  const config = CONFIG_MODAL[acao];
  const pendencias = contarPendenciasDocumentais(colaborador.documentos);
  const ehDesligamento = acao === 'INATIVAR';

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        onClick={enviando ? undefined : aoFechar}
        className="fixed inset-0 bg-[var(--color-overlay-backdrop)]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={idDescricao}
        className="relative z-10 w-full max-w-lg rounded-[var(--radius-card)] border border-border-default bg-surface-primary text-text-primary shadow-[var(--shadow-level-3)]"
      >
        <header className="flex items-start justify-between gap-3 border-b border-border-default px-5 py-4">
          <div className="flex items-start gap-2.5">
            {ehDesligamento && (
              <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-danger-bg text-danger-icon">
                <Warning size={18} weight="fill" aria-hidden="true" />
              </span>
            )}
            <div>
              <h2 id={idTitulo} className="text-base font-semibold text-text-primary">
                {config.titulo}
              </h2>
              <p id={idDescricao} className="mt-0.5 text-xs text-text-secondary">
                {colaborador.nomeCompleto} • {colaborador.numCrp || 'CRP em emissão'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={enviando}
            onClick={aoFechar}
            aria-label="Fechar confirmação"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-text-secondary transition-colors hover:bg-surface-tertiary hover:text-text-primary disabled:opacity-50"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="space-y-4 px-5 py-4">
          {ehDesligamento ? (
            <>
              <Alert variant="danger" title="O desligamento revoga o acesso imediatamente">
                <p>
                  Ao confirmar a inativação de <strong>{colaborador.nomeCompleto}</strong>, todas
                  as sessões ativas serão encerradas e o acesso ao sistema será revogado
                  imediatamente.
                </p>
                <p className="mt-2 text-xs opacity-95">
                  O cadastro e o histórico clínico dos atendimentos já realizados permanecem
                  preservados em conformidade com o CFP e a LGPD (sem exclusão física).
                </p>
              </Alert>

              <Textarea
                id="motivo-inativacao-colaborador"
                label="Motivo ou observação do desligamento (opcional)"
                placeholder="Ex.: Encerramento do ciclo voluntário, solicitação do profissional ou pausa temporária..."
                rows={3}
                disabled={enviando}
                value={motivo}
                onChange={(evento) => definirMotivo(evento.target.value)}
              />
            </>
          ) : acao === 'APROVAR' ? (
            <>
              <Alert variant="info" title="Liberação de acesso e entrada na grade de atendimento">
                Ao aprovar este cadastro, o psicólogo voluntário passará ao status{' '}
                <strong>Ativo</strong>, ficando habilitado para acessar o sistema e receber
                vinculações de pacientes compatíveis com sua disponibilidade.
              </Alert>

              {pendencias.pendente && (
                <Alert variant="warning" title="Documentação obrigatória ainda pendente">
                  Constam {pendencias.obrigatoriosValidados} de {pendencias.totalObrigatorios}{' '}
                  documentos obrigatórios (Carteira do CRP e Termo de Adesão) validados. Recomenda-se
                  conferir os anexos na aba Documentos antes ou logo após a aprovação.
                </Alert>
              )}
            </>
          ) : (
            <Alert variant="info" title="Restabelecimento do vínculo ativo">
              Ao confirmar a reativação, <strong>{colaborador.nomeCompleto}</strong> voltará ao
              status <strong>Ativo</strong> e poderá novamente acessar o AcolherDigital com suas
              credenciais válidas.
            </Alert>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-border-default bg-surface-secondary px-5 py-3.5">
          <Button
            ref={botaoCancelarRef}
            variant="secondary"
            disabled={enviando}
            onClick={aoFechar}
          >
            Cancelar
          </Button>
          <Button
            variant={config.varianteBotao}
            loading={enviando}
            loadingLabel={config.rotuloCarregando}
            onClick={() => void aoConfirmar(motivo.trim() || undefined)}
          >
            {config.rotuloConfirmar}
          </Button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
