import { ArrowsClockwise, FilePdf, Trash, UploadSimple } from '@phosphor-icons/react';
import { useId, useRef, useState, type ChangeEvent } from 'react';
import { cn } from '../../utils/cn';
import { formatarTamanhoArquivoPdf, validarArquivoPdf } from '../../utils/validacaoPdf';
import { Button } from './Button';

export interface CampoUploadPdfProps {
  id?: string;
  rotulo: string;
  descricaoAjuda?: string;
  arquivo: File | null;
  erro?: string;
  obrigatorio?: boolean;
  desabilitado?: boolean;
  aoAlterarArquivo: (arquivo: File | null) => void;
  aoErroValidacaoLocal?: (mensagem: string | null) => void;
}

/**
 * Campo reutilizável e acessível de upload de documento PDF (máx. 10 MB, validação `%PDF-`).
 * Utilizado nas páginas públicas de inscrição e nos painéis internos de gestão documental.
 */
export function CampoUploadPdf({
  id,
  rotulo,
  descricaoAjuda,
  arquivo,
  erro,
  obrigatorio = false,
  desabilitado = false,
  aoAlterarArquivo,
  aoErroValidacaoLocal,
}: CampoUploadPdfProps) {
  const [erroLocal, definirErroLocal] = useState<string | null>(null);
  const [validando, definirValidando] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const idGerado = useId();
  const idCampo = id ?? idGerado;
  const idAjuda = `${idCampo}-ajuda`;
  const idErro = `${idCampo}-erro`;

  const mensagemErroExibida = erroLocal ?? erro ?? null;

  async function lidarSelecaoArquivo(evento: ChangeEvent<HTMLInputElement>) {
    const selecionado = evento.target.files?.[0] ?? null;
    if (!selecionado) {
      return;
    }

    definirValidando(true);
    definirErroLocal(null);
    aoErroValidacaoLocal?.(null);

    try {
      const falha = await validarArquivoPdf(selecionado);
      if (falha) {
        definirErroLocal(falha);
        aoErroValidacaoLocal?.(falha);
        aoAlterarArquivo(null);
        if (inputRef.current) {
          inputRef.current.value = '';
        }
        return;
      }

      aoAlterarArquivo(selecionado);
    } finally {
      definirValidando(false);
    }
  }

  function lidarRemoverArquivo() {
    if (desabilitado) return;
    definirErroLocal(null);
    aoErroValidacaoLocal?.(null);
    aoAlterarArquivo(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  }

  function abrirSeletorArquivo() {
    if (desabilitado || validando) return;
    inputRef.current?.click();
  }

  const describedBy = [
    descricaoAjuda ? idAjuda : null,
    mensagemErroExibida ? idErro : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="space-y-1.5">
      <label htmlFor={idCampo} className="block text-sm font-medium text-text-primary">
        {rotulo}{' '}
        {obrigatorio ? (
          <span className="text-danger-fg" aria-hidden="true">
            *
          </span>
        ) : (
          <span className="text-xs font-normal text-text-muted">(opcional)</span>
        )}
      </label>

      {descricaoAjuda && (
        <p id={idAjuda} className="text-xs leading-[1.45] text-text-secondary">
          {descricaoAjuda}
        </p>
      )}

      <input
        ref={inputRef}
        id={idCampo}
        type="file"
        accept=".pdf,application/pdf"
        disabled={desabilitado || validando}
        aria-invalid={mensagemErroExibida ? true : undefined}
        aria-describedby={describedBy || undefined}
        onChange={(evento) => void lidarSelecaoArquivo(evento)}
        className={cn(
          'block w-full cursor-pointer rounded-[var(--radius-control)] border bg-surface-control px-3 py-2 text-xs text-text-primary',
          'file:mr-3 file:cursor-pointer file:rounded file:border-0 file:bg-brand-blue-soft file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-brand-blue-interactive',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus',
          'disabled:cursor-not-allowed disabled:opacity-60',
          mensagemErroExibida ? 'border-danger-border' : 'border-border-strong',
          arquivo ? 'sr-only' : '',
        )}
      />

      {arquivo ? (
        <div
          className={cn(
            'flex flex-col justify-between gap-3 rounded-[var(--radius-control)] border bg-surface-primary p-3 sm:flex-row sm:items-center',
            mensagemErroExibida ? 'border-danger-border' : 'border-border-default',
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-brand-blue-soft text-brand-blue-interactive">
              <FilePdf size={18} weight="fill" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-text-primary">{arquivo.name}</p>
              <p className="text-[11px] text-text-muted tabular-nums">
                PDF selecionado • {formatarTamanhoArquivoPdf(arquivo.size) || 'Válido'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={desabilitado || validando}
              leftIcon={<ArrowsClockwise size={14} />}
              onClick={abrirSeletorArquivo}
            >
              Trocar
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={desabilitado || validando}
              leftIcon={<Trash size={14} />}
              onClick={lidarRemoverArquivo}
              aria-label={`Remover arquivo ${arquivo.name}`}
              className="text-danger-fg hover:bg-danger-bg"
            >
              Remover
            </Button>
          </div>
        </div>
      ) : (
        <p className="inline-flex items-center gap-1.5 text-[11px] text-text-muted">
          <UploadSimple size={13} aria-hidden="true" />
          <span>Formato obrigatório: PDF (.pdf) até 10 MB.</span>
        </p>
      )}

      {validando && (
        <p className="text-xs text-text-muted" role="status">
          Verificando formato e integridade do PDF...
        </p>
      )}

      {mensagemErroExibida && (
        <p id={idErro} role="alert" className="text-xs font-medium text-danger-fg">
          {mensagemErroExibida}
        </p>
      )}
    </div>
  );
}
