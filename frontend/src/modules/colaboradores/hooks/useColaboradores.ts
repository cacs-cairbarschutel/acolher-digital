import { useCallback, useEffect, useState } from 'react';
import { formatBrDateTime } from '../../../shared/utils/date';
import { downloadBlobFile } from '../../../shared/utils/download';
import { COLABORADORES_DEV_INICIAIS } from '../mocks/colaboradoresDev';
import {
  alterarStatusColaboradorApi,
  alterarValidacaoDocumentoApi,
  baixarDocumentoColaboradorApi,
  enviarDocumentoColaboradorApi,
  listarColaboradores,
} from '../services/colaboradorServico';
import type {
  AcaoAlteracaoStatusColaborador,
  ArquivoColaboradorDTO,
  ColaboradorDTO,
  FeedbackColaboradores,
  StatusColaborador,
  TipoDocumentoColaborador,
} from '../types/colaborador';
import {
  ROTULO_TIPO_DOCUMENTO,
  extrairMensagemErroRfc7807,
} from '../utils/colaboradores';

export interface OpcoesUseColaboradores {
  nomeAtor: string;
  modoSimuladoDev: boolean;
}

function mapearStatusPorAcao(acao: AcaoAlteracaoStatusColaborador): StatusColaborador {
  if (acao === 'INATIVAR') return 'INATIVO';
  return 'ATIVO';
}

export function useColaboradores({ nomeAtor, modoSimuladoDev }: OpcoesUseColaboradores) {
  const [colaboradores, definirColaboradores] = useState<ColaboradorDTO[]>(() =>
    import.meta.env.DEV && modoSimuladoDev ? [...COLABORADORES_DEV_INICIAIS] : [],
  );
  const [carregando, definirCarregando] = useState<boolean>(
    () => !(import.meta.env.DEV && modoSimuladoDev),
  );
  const [erroCarregamento, definirErroCarregamento] = useState<string | null>(null);
  const [feedback, definirFeedback] = useState<FeedbackColaboradores | null>(null);

  const [alterandoStatus, definirAlterandoStatus] = useState(false);
  const [enviandoDocumento, definirEnviandoDocumento] = useState(false);
  const [baixandoDocumentoId, definirBaixandoDocumentoId] = useState<string | null>(null);
  const [validandoDocumentoId, definirValidandoDocumentoId] = useState<string | null>(null);

  const carregarLista = useCallback(async () => {
    if (import.meta.env.DEV && modoSimuladoDev) {
      definirColaboradores([...COLABORADORES_DEV_INICIAIS]);
      definirErroCarregamento(null);
      definirCarregando(false);
      return;
    }

    definirCarregando(true);
    definirErroCarregamento(null);

    try {
      const lista = await listarColaboradores();
      definirColaboradores(lista);
    } catch (erro) {
      definirErroCarregamento(
        extrairMensagemErroRfc7807(
          erro,
          'Não foi possível carregar a lista de psicólogos voluntários. Tente novamente.',
        ),
      );
    } finally {
      definirCarregando(false);
    }
  }, [modoSimuladoDev]);

  useEffect(() => {
    void carregarLista();
  }, [carregarLista]);

  const limparFeedback = useCallback(() => definirFeedback(null), []);

  const alterarStatus = useCallback(
    async (
      idColaborador: string,
      acao: AcaoAlteracaoStatusColaborador,
      motivo?: string,
    ): Promise<boolean> => {
      if (alterandoStatus) return false;
      const alvo = colaboradores.find((item) => item.id === idColaborador);
      if (!alvo) return false;

      definirAlterandoStatus(true);
      try {
        const novoStatus = mapearStatusPorAcao(acao);

        if (import.meta.env.DEV && modoSimuladoDev) {
          definirColaboradores((anterior) =>
            anterior.map((item) =>
              item.id === idColaborador
                ? {
                    ...item,
                    statusColaborador: novoStatus,
                    ativo: novoStatus !== 'INATIVO',
                  }
                : item,
            ),
          );
        } else {
          const atualizado = await alterarStatusColaboradorApi(idColaborador, { acao, motivo });
          definirColaboradores((anterior) =>
            anterior.map((item) =>
              item.id === idColaborador
                ? (atualizado ?? {
                    ...item,
                    statusColaborador: novoStatus,
                    ativo: novoStatus !== 'INATIVO',
                  })
                : item,
            ),
          );
        }

        if (acao === 'INATIVAR') {
          definirFeedback({
            variante: 'warning',
            titulo: 'Voluntário desligado e acesso revogado',
            mensagem: `${alvo.nomeCompleto} foi inativado(a). O acesso ao sistema foi revogado imediatamente e o histórico permanece preservado.`,
          });
        } else if (acao === 'APROVAR') {
          definirFeedback({
            variante: 'success',
            titulo: 'Cadastro aprovado com sucesso',
            mensagem: `${alvo.nomeCompleto} agora está ativo(a) e habilitado(a) para atendimento.`,
          });
        } else {
          definirFeedback({
            variante: 'success',
            titulo: 'Voluntário reativado com sucesso',
            mensagem: `${alvo.nomeCompleto} retornou ao status Ativo no sistema.`,
          });
        }

        return true;
      } catch (erro) {
        definirFeedback({
          variante: 'danger',
          titulo: 'Não foi possível atualizar o status',
          mensagem: extrairMensagemErroRfc7807(
            erro,
            'Ocorreu uma falha ao atualizar a situação do psicólogo voluntário.',
          ),
        });
        return false;
      } finally {
        definirAlterandoStatus(false);
      }
    },
    [alterandoStatus, colaboradores, modoSimuladoDev],
  );

  const enviarDocumento = useCallback(
    async (
      idColaborador: string,
      tipoArquivo: TipoDocumentoColaborador,
      arquivo: File,
      statusDocumento?: 'ASSINADO' | 'VIGENTE',
    ): Promise<boolean> => {
      if (enviandoDocumento) return false;
      definirEnviandoDocumento(true);

      const statusResolvido: 'ASSINADO' | 'VIGENTE' =
        statusDocumento ?? (tipoArquivo === 'TERMO_ADESAO' ? 'ASSINADO' : 'VIGENTE');

      try {
        let novoDocumento: ArquivoColaboradorDTO;

        if (import.meta.env.DEV && modoSimuladoDev) {
          novoDocumento = {
            id: `arq-dev-${Date.now()}`,
            tituloArquivo: arquivo.name,
            tipoArquivo,
            statusDocumento: statusResolvido,
            dataUpload: formatBrDateTime(new Date()),
            enviadoPor: nomeAtor,
            validado: false,
            validadoPor: null,
            validadoEm: null,
            tamanhoBytes: arquivo.size,
            ativo: true,
          };
        } else {
          const respostaApi = await enviarDocumentoColaboradorApi(idColaborador, {
            tipoArquivo,
            statusDocumento: statusResolvido,
            arquivo,
          });
          novoDocumento = respostaApi ?? {
            id: `arq-${Date.now()}`,
            tituloArquivo: arquivo.name,
            tipoArquivo,
            statusDocumento: statusResolvido,
            dataUpload: formatBrDateTime(new Date()),
            enviadoPor: nomeAtor,
            validado: false,
            validadoPor: null,
            validadoEm: null,
            tamanhoBytes: arquivo.size,
            ativo: true,
          };
        }

        definirColaboradores((anterior) =>
          anterior.map((item) => {
            if (item.id !== idColaborador) return item;
            const restantes = item.documentos.filter((doc) => doc.tipoArquivo !== tipoArquivo);
            return {
              ...item,
              documentos: [...restantes, novoDocumento],
            };
          }),
        );

        definirFeedback({
          variante: 'success',
          titulo:
            statusResolvido === 'ASSINADO'
              ? 'Versão assinada anexada com sucesso'
              : 'Documento enviado com sucesso',
          mensagem: `${ROTULO_TIPO_DOCUMENTO[tipoArquivo]} (${arquivo.name}) foi anexado ao cadastro.`,
        });
        return true;
      } catch (erro) {
        definirFeedback({
          variante: 'danger',
          titulo: 'Falha ao enviar documento PDF',
          mensagem: extrairMensagemErroRfc7807(
            erro,
            'Não foi possível concluir o envio do arquivo PDF. Verifique o tamanho (máx. 10 MB) e tente novamente.',
          ),
        });
        return false;
      } finally {
        definirEnviandoDocumento(false);
      }
    },
    [enviandoDocumento, modoSimuladoDev, nomeAtor],
  );

  const alterarValidacaoDocumento = useCallback(
    async (idColaborador: string, idArquivo: string, validado: boolean): Promise<void> => {
      if (validandoDocumentoId) return;
      definirValidandoDocumentoId(idArquivo);

      try {
        const atualizadoApi =
          import.meta.env.DEV && modoSimuladoDev
            ? null
            : await alterarValidacaoDocumentoApi(idColaborador, idArquivo, validado);

        const agora = formatBrDateTime(new Date());

        definirColaboradores((anterior) =>
          anterior.map((item) => {
            if (item.id !== idColaborador) return item;
            return {
              ...item,
              documentos: item.documentos.map((doc) => {
                if (doc.id !== idArquivo) return doc;
                return (
                  atualizadoApi ?? {
                    ...doc,
                    validado,
                    validadoPor: validado ? nomeAtor : null,
                    validadoEm: validado ? agora : null,
                  }
                );
              }),
            };
          }),
        );

        definirFeedback({
          variante: validado ? 'success' : 'info',
          titulo: validado ? 'Documento validado' : 'Documento devolvido para reavaliação',
          mensagem: validado
            ? 'A conferência documental foi registrada com sucesso.'
            : 'O documento foi marcado novamente como aguardando validação.',
        });
      } catch (erro) {
        definirFeedback({
          variante: 'danger',
          titulo: 'Não foi possível atualizar a validação',
          mensagem: extrairMensagemErroRfc7807(
            erro,
            'Não foi possível alterar o status de validação deste documento.',
          ),
        });
      } finally {
        definirValidandoDocumentoId(null);
      }
    },
    [modoSimuladoDev, nomeAtor, validandoDocumentoId],
  );

  const baixarDocumento = useCallback(
    async (idArquivo: string, tituloArquivo: string): Promise<void> => {
      if (baixandoDocumentoId) return;
      definirBaixandoDocumentoId(idArquivo);

      try {
        if (import.meta.env.DEV && modoSimuladoDev) {
          const blobSimulado = new Blob(
            [`%PDF-1.4\n% Documento simulado em DEV: ${tituloArquivo}\n%%EOF\n`],
            { type: 'application/pdf' },
          );
          downloadBlobFile(blobSimulado, tituloArquivo || `documento_${idArquivo}.pdf`);
          definirFeedback({
            variante: 'info',
            titulo: 'Download simulado (DEV)',
            mensagem: `O arquivo ${tituloArquivo} foi gerado localmente para pré-visualização.`,
          });
          return;
        }

        const nomeBaixado = await baixarDocumentoColaboradorApi(idArquivo, tituloArquivo);
        definirFeedback({
          variante: 'info',
          titulo: 'Download concluído',
          mensagem: `O arquivo ${nomeBaixado} foi baixado com segurança pelo canal autenticado.`,
        });
      } catch (erro) {
        definirFeedback({
          variante: 'danger',
          titulo: 'Não foi possível baixar o documento',
          mensagem: extrairMensagemErroRfc7807(
            erro,
            'Falha ao obter o arquivo PDF pelo endpoint autenticado. Verifique se o servidor está ativo e tente novamente.',
          ),
        });
      } finally {
        definirBaixandoDocumentoId(null);
      }
    },
    [baixandoDocumentoId, modoSimuladoDev],
  );

  return {
    colaboradores,
    carregando,
    erroCarregamento,
    feedback,
    alterandoStatus,
    enviandoDocumento,
    baixandoDocumentoId,
    validandoDocumentoId,
    definirFeedback,
    limparFeedback,
    recarregar: carregarLista,
    alterarStatus,
    enviarDocumento,
    alterarValidacaoDocumento,
    baixarDocumento,
  };
}
