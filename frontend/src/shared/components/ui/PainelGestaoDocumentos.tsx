import {
  Check,
  DownloadSimple,
  FileArrowUp,
  FilePdf,
  LockSimple,
  PencilSimpleLine,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import type {
  DocumentoCicloVidaItem,
  OpcaoTipoDocumentoUpload,
  PermissoesGestaoDocumentos,
  SelecaoUploadDocumentoPdf,
} from '../../types/documento';
import { formatarTamanhoArquivoPdf, validarArquivoPdf } from '../../utils/validacaoPdf';
import { Alert } from './Alert';
import { BadgeStatusDocumento } from './BadgeStatusDocumento';
import { Button } from './Button';
import { CampoUploadPdf } from './CampoUploadPdf';
import { Input } from './Input';
import { Select } from './Select';

export interface PainelGestaoDocumentosProps {
  chaveContexto: string;
  subtitulo: string;
  tituloUploadPadrao?: string;
  mensagemVazio: string;
  documentos: readonly DocumentoCicloVidaItem[];
  opcoesTipoUpload: readonly OpcaoTipoDocumentoUpload[];
  permissoes: PermissoesGestaoDocumentos;
  enviandoDocumento?: boolean;
  baixandoDocumentoId?: string | null;
  validandoDocumentoId?: string | null;
  aoEnviarDocumento: (selecao: SelecaoUploadDocumentoPdf) => Promise<boolean> | void;
  aoBaixarDocumento: (idArquivo: string, nomeArquivo: string) => Promise<void> | void;
  aoAlterarValidacao?: (idArquivo: string, validado: boolean) => Promise<void> | void;
  aoRemoverDocumento?: (idArquivo: string) => void;
}

interface ModoUploadEstado {
  aberto: boolean;
  ehVersaoAssinada: boolean;
  chaveTipo: string;
  statusDestino: 'ASSINADO' | 'VIGENTE';
  tituloPainel: string;
}

/**
 * Componente compartilhado de gestão do ciclo de vida documental (`DA-002`)
 * reutilizado nos Drawers de Pacientes, Triagem, Psicólogos Voluntários e Meu Perfil.
 *
 * - Exibe status explícito com ícone + texto (`PENDENTE_ASSINATURA`, `ASSINADO`, `VIGENTE`)
 * - Para `PENDENTE_ASSINATURA`: exibe "Baixar Minuta (PDF)" + "Anexar Versão Assinada (PDF)"
 * - Para `ASSINADO` ou `VIGENTE`: exibe "Baixar PDF" (download autenticado via Blob)
 * - Respeita RBAC granular (`podeEnviar`, `podeBaixar`, `podeValidar`)
 */
export function PainelGestaoDocumentos({
  chaveContexto,
  subtitulo,
  tituloUploadPadrao = 'Anexar documento PDF',
  mensagemVazio,
  documentos,
  opcoesTipoUpload,
  permissoes,
  enviandoDocumento = false,
  baixandoDocumentoId = null,
  validandoDocumentoId = null,
  aoEnviarDocumento,
  aoBaixarDocumento,
  aoAlterarValidacao,
  aoRemoverDocumento,
}: PainelGestaoDocumentosProps) {
  const primeiraOpcao = opcoesTipoUpload[0];
  const [modoUpload, definirModoUpload] = useState<ModoUploadEstado>({
    aberto: false,
    ehVersaoAssinada: false,
    chaveTipo: primeiraOpcao?.valor ?? 'outro',
    statusDestino: primeiraOpcao?.statusPadrao ?? 'VIGENTE',
    tituloPainel: tituloUploadPadrao,
  });
  const [rotuloPersonalizado, definirRotuloPersonalizado] = useState('');
  const [arquivoSelecionado, definirArquivoSelecionado] = useState<File | null>(null);
  const [erroRotulo, definirErroRotulo] = useState<string | undefined>(undefined);
  const [erroArquivo, definirErroArquivo] = useState<string | undefined>(undefined);

  useEffect(() => {
    const padrao = opcoesTipoUpload[0];
    definirModoUpload({
      aberto: false,
      ehVersaoAssinada: false,
      chaveTipo: padrao?.valor ?? 'outro',
      statusDestino: padrao?.statusPadrao ?? 'VIGENTE',
      tituloPainel: tituloUploadPadrao,
    });
    definirRotuloPersonalizado('');
    definirArquivoSelecionado(null);
    definirErroRotulo(undefined);
    definirErroArquivo(undefined);
  }, [chaveContexto, opcoesTipoUpload, tituloUploadPadrao]);

  if (!permissoes.podeBaixar && !permissoes.podeEnviar) {
    return (
      <Alert variant="warning" title="Acesso documental restrito">
        <span className="inline-flex items-start gap-2">
          <LockSimple size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            Seu perfil não possui autorização para visualizar, enviar ou baixar documentos neste
            cadastro.
          </span>
        </span>
      </Alert>
    );
  }

  function abrirPainelUpload(opcoes?: {
    chaveTipo?: string;
    ehVersaoAssinada?: boolean;
    titulo?: string;
  }) {
    const opcaoEncontrada = opcoes?.chaveTipo
      ? opcoesTipoUpload.find((item) => item.valor === opcoes.chaveTipo)
      : opcoesTipoUpload[0];

    const chaveResolvida = opcaoEncontrada?.valor ?? opcoesTipoUpload[0]?.valor ?? 'outro';
    const ehAssinada = Boolean(opcoes?.ehVersaoAssinada);
    const statusDestino: 'ASSINADO' | 'VIGENTE' = ehAssinada
      ? 'ASSINADO'
      : (opcaoEncontrada?.statusPadrao ?? 'VIGENTE');

    definirModoUpload({
      aberto: true,
      ehVersaoAssinada: ehAssinada,
      chaveTipo: chaveResolvida,
      statusDestino,
      tituloPainel:
        opcoes?.titulo ??
        (ehAssinada ? 'Anexar versão assinada (PDF)' : tituloUploadPadrao),
    });
    definirRotuloPersonalizado('');
    definirArquivoSelecionado(null);
    definirErroRotulo(undefined);
    definirErroArquivo(undefined);
  }

  function fecharPainelUpload() {
    if (enviandoDocumento) return;
    definirModoUpload((anterior) => ({ ...anterior, aberto: false }));
    definirRotuloPersonalizado('');
    definirArquivoSelecionado(null);
    definirErroRotulo(undefined);
    definirErroArquivo(undefined);
  }

  async function confirmarEnvio() {
    if (enviandoDocumento) return;

    let possuiErro = false;

    if (modoUpload.chaveTipo === 'outro' && !rotuloPersonalizado.trim()) {
      definirErroRotulo('Informe a identificação do documento antes de enviar.');
      possuiErro = true;
    }

    if (!arquivoSelecionado) {
      definirErroArquivo('Selecione um documento PDF válido (máximo de 10 MB) para enviar.');
      possuiErro = true;
    } else {
      const falhaPdf = await validarArquivoPdf(arquivoSelecionado);
      if (falhaPdf) {
        definirErroArquivo(falhaPdf);
        possuiErro = true;
      }
    }

    if (possuiErro || !arquivoSelecionado) return;

    const opcaoSelecionada = opcoesTipoUpload.find((item) => item.valor === modoUpload.chaveTipo);
    const rotuloFinal =
      modoUpload.chaveTipo === 'outro'
        ? rotuloPersonalizado.trim()
        : (opcaoSelecionada?.rotulo ?? 'Documento PDF');

    const statusFinal: 'ASSINADO' | 'VIGENTE' = modoUpload.ehVersaoAssinada
      ? 'ASSINADO'
      : (opcaoSelecionada?.statusPadrao ?? modoUpload.statusDestino);

    const resultado = await aoEnviarDocumento({
      arquivo: arquivoSelecionado,
      chaveTipo: modoUpload.chaveTipo,
      rotuloTipo: rotuloFinal,
      tipoArquivo: opcaoSelecionada?.tipoArquivo ?? 'FICHA_CADASTRAL',
      statusDocumento: statusFinal,
    });

    if (resultado !== false) {
      definirModoUpload((anterior) => ({ ...anterior, aberto: false }));
      definirRotuloPersonalizado('');
      definirArquivoSelecionado(null);
      definirErroRotulo(undefined);
      definirErroArquivo(undefined);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-3">
        <p className="text-xs font-medium text-text-muted">{subtitulo}</p>
        {permissoes.podeEnviar && (
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<UploadSimple size={16} />}
            onClick={() => abrirPainelUpload()}
          >
            Enviar documento PDF
          </Button>
        )}
      </div>

      {modoUpload.aberto && permissoes.podeEnviar && (
        <div className="space-y-3.5 rounded-[var(--radius-card)] border border-info-border bg-surface-secondary p-4">
          <div className="space-y-1">
            <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-text-primary">
              <FileArrowUp size={18} className="text-brand-blue-interactive" aria-hidden="true" />
              <span>{modoUpload.tituloPainel}</span>
            </h3>
            {modoUpload.ehVersaoAssinada && (
              <p className="text-xs text-text-secondary">
                Ao concluir o envio, o documento será registrado com status{' '}
                <strong className="text-text-primary">Assinado</strong> e substituirá a minuta
                pendente de assinatura.
              </p>
            )}
          </div>

          <Select
            id={`upload-tipo-documento-${chaveContexto}`}
            label="Tipo de documento"
            required
            disabled={enviandoDocumento || modoUpload.ehVersaoAssinada}
            options={opcoesTipoUpload.map((item) => ({
              value: item.valor,
              label: item.rotulo,
            }))}
            value={modoUpload.chaveTipo}
            onChange={(evento) => {
              const proximaChave = evento.target.value;
              const encontrada = opcoesTipoUpload.find((item) => item.valor === proximaChave);
              definirModoUpload((anterior) => ({
                ...anterior,
                chaveTipo: proximaChave,
                statusDestino: encontrada?.statusPadrao ?? 'VIGENTE',
              }));
              definirErroRotulo(undefined);
            }}
          />

          {modoUpload.chaveTipo === 'outro' && (
            <Input
              label="Identificação do documento"
              required
              disabled={enviandoDocumento}
              placeholder="Ex.: Declaração escolar, Documento do responsável, Relatório CRAS"
              value={rotuloPersonalizado}
              error={erroRotulo}
              onChange={(evento) => {
                definirRotuloPersonalizado(evento.target.value);
                if (erroRotulo) definirErroRotulo(undefined);
              }}
            />
          )}

          <CampoUploadPdf
            id={`upload-arquivo-pdf-${chaveContexto}`}
            rotulo="Arquivo PDF"
            descricaoAjuda="Envie exclusivamente documento em formato PDF (tamanho máximo de 10 MB)."
            arquivo={arquivoSelecionado}
            erro={erroArquivo}
            obrigatorio
            desabilitado={enviandoDocumento}
            aoAlterarArquivo={(proximoArquivo) => {
              definirArquivoSelecionado(proximoArquivo);
              if (proximoArquivo) definirErroArquivo(undefined);
            }}
            aoErroValidacaoLocal={(mensagem) => {
              definirErroArquivo(mensagem ?? undefined);
            }}
          />

          <div className="flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={enviandoDocumento}
              onClick={fecharPainelUpload}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<UploadSimple size={15} />}
              loading={enviandoDocumento}
              loadingLabel="Enviando PDF..."
              onClick={() => void confirmarEnvio()}
            >
              Confirmar envio
            </Button>
          </div>
        </div>
      )}

      {documentos.length === 0 ? (
        <Alert variant="info">{mensagemVazio}</Alert>
      ) : (
        <ul className="space-y-3">
          {documentos.map((doc) => {
            const possuiArquivo = Boolean(doc.nomeArquivo);
            const aguardandoAssinatura =
              possuiArquivo && doc.statusDocumento === 'PENDENTE_ASSINATURA';
            const baixandoEste = baixandoDocumentoId === doc.id;
            const validandoEste = validandoDocumentoId === doc.id;

            return (
              <li
                key={doc.id}
                className="flex flex-col justify-between gap-3 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4 sm:flex-row sm:items-start"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-text-primary">
                      <FilePdf
                        size={16}
                        className="shrink-0 text-brand-blue-interactive"
                        aria-hidden="true"
                      />
                      <span>{doc.titulo}</span>
                    </span>
                    <BadgeStatusDocumento
                      statusDocumento={doc.statusDocumento}
                      possuiArquivo={possuiArquivo}
                      validado={Boolean(doc.validado)}
                    />
                  </div>

                  {possuiArquivo ? (
                    <div className="space-y-0.5 text-xs text-text-secondary">
                      <p className="break-all font-medium text-text-primary">
                        {doc.nomeArquivo}
                        {doc.tamanhoBytes ? (
                          <span className="ml-1.5 font-normal text-text-muted tabular-nums">
                            ({formatarTamanhoArquivoPdf(doc.tamanhoBytes)})
                          </span>
                        ) : null}
                      </p>
                      {(doc.enviadoPor || doc.enviadoEm) && (
                        <p className="tabular-nums">
                          {doc.enviadoPor ? `Enviado por ${doc.enviadoPor}` : 'Gerado'}
                          {doc.enviadoEm ? ` em ${doc.enviadoEm}` : ''}
                        </p>
                      )}
                      {doc.validado && doc.validadoPor && (
                        <p className="font-medium text-success-fg tabular-nums">
                          Validado por {doc.validadoPor}
                          {doc.validadoEm ? ` em ${doc.validadoEm}` : ''}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-text-muted">
                      Nenhum arquivo PDF enviado até o momento.
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  {aguardandoAssinatura && permissoes.podeBaixar && doc.nomeArquivo && (
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<DownloadSimple size={15} />}
                      loading={baixandoEste}
                      loadingLabel="Baixando..."
                      disabled={baixandoDocumentoId !== null && !baixandoEste}
                      onClick={() => void aoBaixarDocumento(doc.id, doc.nomeArquivo!)}
                    >
                      Baixar Minuta (PDF)
                    </Button>
                  )}

                  {aguardandoAssinatura && permissoes.podeEnviar && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<PencilSimpleLine size={15} />}
                      onClick={() =>
                        abrirPainelUpload({
                          chaveTipo: doc.chaveTipo,
                          ehVersaoAssinada: true,
                          titulo: `Anexar versão assinada — ${doc.titulo}`,
                        })
                      }
                    >
                      Anexar Versão Assinada (PDF)
                    </Button>
                  )}

                  {possuiArquivo && !aguardandoAssinatura && permissoes.podeBaixar && doc.nomeArquivo && (
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<DownloadSimple size={15} />}
                      loading={baixandoEste}
                      loadingLabel="Baixando..."
                      disabled={baixandoDocumentoId !== null && !baixandoEste}
                      onClick={() => void aoBaixarDocumento(doc.id, doc.nomeArquivo!)}
                    >
                      Baixar PDF
                    </Button>
                  )}

                  {!aguardandoAssinatura && permissoes.podeEnviar && (
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<UploadSimple size={15} />}
                      onClick={() => abrirPainelUpload({ chaveTipo: doc.chaveTipo })}
                    >
                      {possuiArquivo ? 'Substituir' : 'Enviar PDF'}
                    </Button>
                  )}

                  {possuiArquivo &&
                    !aguardandoAssinatura &&
                    permissoes.podeValidar &&
                    aoAlterarValidacao &&
                    !doc.validado && (
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Check size={15} />}
                        loading={validandoEste}
                        loadingLabel="Validando..."
                        disabled={validandoDocumentoId !== null && !validandoEste}
                        onClick={() => void aoAlterarValidacao(doc.id, true)}
                      >
                        Validar
                      </Button>
                    )}

                  {possuiArquivo &&
                    !aguardandoAssinatura &&
                    permissoes.podeValidar &&
                    aoAlterarValidacao &&
                    doc.validado && (
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={validandoEste}
                        disabled={validandoDocumentoId !== null && !validandoEste}
                        onClick={() => void aoAlterarValidacao(doc.id, false)}
                      >
                        Reavaliar
                      </Button>
                    )}

                  {doc.permiteRemocao && permissoes.podeEnviar && aoRemoverDocumento && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => aoRemoverDocumento(doc.id)}
                      aria-label={`Remover ${doc.titulo}`}
                      className="text-danger-fg hover:bg-danger-bg"
                    >
                      <Trash size={15} />
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
