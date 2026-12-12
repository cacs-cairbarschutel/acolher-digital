import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  baixarDocumentoPdfAutenticadoApi,
  enviarDocumentoPdfApi,
  validarDocumentoApi,
} from '../../../shared/api/documentosServico';
import { ApiError } from '../../../shared/api/httpClient';
import type { AlertVariant } from '../../../shared/components/ui/Alert';
import type { AsyncResourceStatus } from '../../../shared/types/async';
import type { TipoArquivoDocumento } from '../../../shared/types/documento';
import type { Weekday } from '../../../shared/types/schedule';
import {
  calculateAgeFromBirthDate,
  formatBrDate,
  formatBrDateTime,
} from '../../../shared/utils/date';
import { downloadBlobFile } from '../../../shared/utils/download';
import type { PatientRegistrationUpdate } from '../../paciente';
import {
  INITIAL_AVAILABLE_PSYCHOLOGISTS,
  INITIAL_DISMISSED_PATIENTS,
  INITIAL_QUEUE_PATIENTS,
} from '../mocks/triagem';
import {
  atualizarCadastroFilaApi,
  cadastrarPacienteFilaApi,
  listarFilaTriagemApi,
  listarPsicologosDisponiveisTriagemApi,
  reativarInscricaoFilaApi,
  registrarDesfechoFilaApi,
  salvarAvaliacaoTriagemApi,
  vincularPsicologoFilaApi,
} from '../services/triagemServico';
import type {
  AvailablePsychologist,
  DismissReason,
  NewQueuePatientInput,
  QueuePatient,
  TriagePriority,
} from '../types/triagem';

export interface QueueFeedbackBanner {
  variant: AlertVariant;
  title: string;
  message: string;
}

export interface DocumentUploadPayload {
  fileName: string;
  docTypeId: string;
  docLabel: string;
  arquivo?: File;
  tipoArquivo?: TipoArquivoDocumento;
  statusDocumento?: 'ASSINADO' | 'VIGENTE';
}

export interface MatchConfirmationParams {
  queueId: string;
  psychologistId: string;
  day: Weekday;
  hour: string;
  tcleConfirmed: boolean;
}

function extrairMensagemErroApi(erro: unknown, fallback: string): string {
  return erro instanceof ApiError ? erro.message : fallback;
}

/**
 * Custom hook de domínio da Fila de Triagem.
 * Integra com `triagemServico` via `apiClient` em sessões reais autenticadas e mantém
 * fallback sintético em memória exclusivamente para sessões DEV simuladas (`import.meta.env.DEV`).
 * Nenhum dado clínico ou de paciente é persistido em `localStorage`.
 */
export function useFilaTriagem(actorName: string, isSimulatedDev = import.meta.env.DEV) {
  const modoSimulado = import.meta.env.DEV && isSimulatedDev;

  const [waitingQueue, setWaitingQueue] = useState<QueuePatient[]>(() =>
    modoSimulado ? [...INITIAL_QUEUE_PATIENTS] : [],
  );
  const [dismissedQueue, setDismissedQueue] = useState<QueuePatient[]>(() =>
    modoSimulado ? [...INITIAL_DISMISSED_PATIENTS] : [],
  );
  const [psychologists, setPsychologists] = useState<AvailablePsychologist[]>(() =>
    modoSimulado ? [...INITIAL_AVAILABLE_PSYCHOLOGISTS] : [],
  );
  const [status, setStatus] = useState<AsyncResourceStatus>(modoSimulado ? 'ready' : 'loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [downloadingDocumentId, setDownloadingDocumentId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<QueueFeedbackBanner | null>(null);

  const carregarFila = useCallback(async () => {
    if (modoSimulado) {
      setLoadError(null);
      setStatus('ready');
      return;
    }

    setStatus('loading');
    setLoadError(null);
    try {
      const [fila, profissionais] = await Promise.all([
        listarFilaTriagemApi(),
        listarPsicologosDisponiveisTriagemApi().catch(() => [] as AvailablePsychologist[]),
      ]);
      setWaitingQueue(fila.filter((item) => !item.desfecho));
      setDismissedQueue(fila.filter((item) => Boolean(item.desfecho)));
      setPsychologists(profissionais);
      setStatus('ready');
    } catch (erro) {
      setLoadError(
        extrairMensagemErroApi(
          erro,
          'Não foi possível carregar a Fila de Triagem a partir do servidor.',
        ),
      );
      setStatus('error');
    }
  }, [modoSimulado]);

  useEffect(() => {
    if (!modoSimulado) {
      void carregarFila();
    }
  }, [carregarFila, modoSimulado]);

  const retry = useCallback(() => {
    void carregarFila();
  }, [carregarFila]);

  const nextProntuario = useMemo(() => {
    const total = waitingQueue.length + dismissedQueue.length + 101;
    return `PRONT-2026-${String(total).padStart(4, '0')}`;
  }, [waitingQueue.length, dismissedQueue.length]);

  const updatePatientAcrossLists = useCallback(
    (queueId: string, updater: (item: QueuePatient) => QueuePatient) => {
      setWaitingQueue((prev) => prev.map((item) => (item.id === queueId ? updater(item) : item)));
      setDismissedQueue((prev) => prev.map((item) => (item.id === queueId ? updater(item) : item)));
    },
    [],
  );

  const saveTriage = useCallback(
    (queueId: string, newPriority: TriagePriority, notes: string, urgenciaAguda = false) => {
      const aplicarLocal = () => {
        const timestamp = formatBrDateTime();
        updatePatientAcrossLists(queueId, (item) => ({
          ...item,
          prioridade: newPriority,
          urgenciaAguda,
          prioridadeDefinidaPor: actorName,
          prioridadeDefinidaEm: timestamp,
          parecerTriagem: notes,
          triagemRegistradaPor: actorName,
          triagemAtualizadaEm: timestamp,
          triagemHistorico: [
            {
              usuario: actorName,
              dataHora: timestamp,
              prioridade: newPriority,
              urgenciaAguda,
              justificativa: notes,
            },
            ...item.triagemHistorico,
          ],
        }));
      };

      if (modoSimulado) {
        aplicarLocal();
        setFeedback({
          variant: 'success',
          title: 'Triagem atualizada em sessão local (DEV)',
          message: `Prioridade definida como "${newPriority}"${urgenciaAguda ? ' com sinalização de urgência aguda' : ''} por ${actorName}.`,
        });
        return;
      }

      setIsSubmitting(true);
      void salvarAvaliacaoTriagemApi(queueId, {
        prioridade: newPriority,
        urgenciaAguda,
        parecerTriagem: notes,
      })
        .then(() => {
          aplicarLocal();
          setFeedback({
            variant: 'success',
            title: 'Triagem salva',
            message: `Prioridade definida como "${newPriority}"${urgenciaAguda ? ' (Urgência aguda)' : ''} e parecer técnico registrado por ${actorName}.`,
          });
        })
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao salvar triagem',
            message: extrairMensagemErroApi(
              erro,
              'Não foi possível salvar a avaliação de triagem.',
            ),
          });
        })
        .finally(() => setIsSubmitting(false));
    },
    [actorName, modoSimulado, updatePatientAcrossLists],
  );

  const saveRegistration = useCallback(
    (queueId: string, updates: PatientRegistrationUpdate) => {
      const aplicarLocal = () => {
        updatePatientAcrossLists(queueId, (item) => ({
          ...item,
          ...updates,
        }));
      };

      if (modoSimulado) {
        aplicarLocal();
        setFeedback({
          variant: 'success',
          title: 'Dados cadastrais atualizados (DEV)',
          message: `As informações cadastrais de ${updates.nome} foram atualizadas por ${actorName}.`,
        });
        return;
      }

      setIsSubmitting(true);
      void atualizarCadastroFilaApi(queueId, updates)
        .then(() => {
          aplicarLocal();
          setFeedback({
            variant: 'success',
            title: 'Dados cadastrais atualizados',
            message: `As informações cadastrais de ${updates.nome} foram salvas por ${actorName}.`,
          });
        })
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao atualizar cadastro',
            message: extrairMensagemErroApi(
              erro,
              'Não foi possível atualizar os dados cadastrais do paciente.',
            ),
          });
        })
        .finally(() => setIsSubmitting(false));
    },
    [actorName, modoSimulado, updatePatientAcrossLists],
  );

  const approveDocument = useCallback(
    (queueId: string, docId: string) => {
      const aplicarLocal = () => {
        const timestamp = formatBrDateTime();
        updatePatientAcrossLists(queueId, (item) => ({
          ...item,
          tcleAssinado: docId === 'termo_responsabilidade' ? true : item.tcleAssinado,
          documentos: item.documentos.map((doc) =>
            doc.id === docId
              ? {
                  ...doc,
                  status: 'Aprovado' as const,
                  statusDocumento:
                    doc.id === 'termo_responsabilidade' || doc.tipoArquivo === 'TCLE'
                      ? ('ASSINADO' as const)
                      : (doc.statusDocumento ?? ('VIGENTE' as const)),
                  arquivo: doc.arquivo ?? `${doc.id}_validado.pdf`,
                  aprovadoPor: actorName,
                  aprovadoEm: timestamp,
                }
              : doc,
          ),
        }));
      };

      if (modoSimulado) {
        aplicarLocal();
        return;
      }

      void validarDocumentoApi(docId, true)
        .then(() => aplicarLocal())
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao validar documento',
            message: extrairMensagemErroApi(erro, 'Não foi possível validar o documento.'),
          });
        });
    },
    [actorName, modoSimulado, updatePatientAcrossLists],
  );

  const revokeDocumentApproval = useCallback(
    (queueId: string, docId: string) => {
      const aplicarLocal = () => {
        updatePatientAcrossLists(queueId, (item) => ({
          ...item,
          documentos: item.documentos.map((doc) =>
            doc.id === docId
              ? {
                  ...doc,
                  status:
                    doc.id === 'termo_responsabilidade' && item.tcleAssinado
                      ? 'Assinado'
                      : doc.arquivo
                        ? 'Anexado'
                        : 'Pendente',
                  aprovadoPor: null,
                  aprovadoEm: null,
                }
              : doc,
          ),
        }));
      };

      if (modoSimulado) {
        aplicarLocal();
        return;
      }

      void validarDocumentoApi(docId, false)
        .then(() => aplicarLocal())
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao reavaliar documento',
            message: extrairMensagemErroApi(erro, 'Não foi possível reavaliar o documento.'),
          });
        });
    },
    [modoSimulado, updatePatientAcrossLists],
  );

  const uploadDocument = useCallback(
    (queueId: string, payload: DocumentUploadPayload) => {
      const ehTcle = payload.docTypeId === 'termo_responsabilidade' || payload.tipoArquivo === 'TCLE';
      const tipoArquivo = payload.tipoArquivo ?? (ehTcle ? 'TCLE' : 'FICHA_CADASTRAL');
      const statusDocumento = payload.statusDocumento ?? (ehTcle ? 'ASSINADO' : 'VIGENTE');

      const aplicarLocal = (idSalvo?: string) => {
        const timestamp = formatBrDateTime();
        updatePatientAcrossLists(queueId, (item) => {
          const existingStandardDoc = item.documentos.find((doc) => doc.id === payload.docTypeId);
          const nextTcleAssinado =
            ehTcle && statusDocumento === 'ASSINADO' ? true : item.tcleAssinado;

          if (existingStandardDoc) {
            return {
              ...item,
              tcleAssinado: nextTcleAssinado,
              documentos: item.documentos.map((doc) =>
                doc.id === payload.docTypeId
                  ? {
                      ...doc,
                      id: idSalvo ?? doc.id,
                      arquivo: payload.fileName,
                      status: statusDocumento === 'ASSINADO' ? 'Assinado' : 'Anexado',
                      tipoArquivo,
                      statusDocumento,
                      tamanhoBytes: payload.arquivo?.size ?? doc.tamanhoBytes,
                      enviadoPor: actorName,
                      enviadoEm: timestamp,
                      aprovadoPor: null,
                      aprovadoEm: null,
                    }
                  : doc,
              ),
            };
          }

          return {
            ...item,
            tcleAssinado: nextTcleAssinado,
            documentos: [
              ...item.documentos,
              {
                id: idSalvo ?? `${payload.docTypeId}_${Date.now()}`,
                nome: payload.docLabel,
                arquivo: payload.fileName,
                status: statusDocumento === 'ASSINADO' ? 'Assinado' : 'Anexado',
                tipoArquivo,
                statusDocumento,
                tamanhoBytes: payload.arquivo?.size,
                enviadoPor: actorName,
                enviadoEm: timestamp,
                custom: payload.docTypeId === 'outro',
              },
            ],
          };
        });
      };

      if (modoSimulado || !payload.arquivo) {
        aplicarLocal();
        setFeedback({
          variant: 'success',
          title:
            statusDocumento === 'ASSINADO'
              ? 'Versão assinada anexada'
              : 'Documento PDF anexado',
          message: `"${payload.docLabel}" (${payload.fileName}) anexado por ${actorName}.`,
        });
        return;
      }

      setIsSubmitting(true);
      void enviarDocumentoPdfApi({
        arquivo: payload.arquivo,
        tituloArquivo: payload.fileName,
        tipoArquivo,
        statusDocumento,
        idPaciente: queueId,
      })
        .then((salvo) => {
          aplicarLocal(salvo?.idArquivo || undefined);
          setFeedback({
            variant: 'success',
            title:
              statusDocumento === 'ASSINADO'
                ? 'Versão assinada anexada'
                : 'Documento PDF anexado',
            message: `"${payload.docLabel}" (${payload.fileName}) enviado com sucesso por ${actorName}.`,
          });
        })
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Falha ao enviar documento PDF',
            message: extrairMensagemErroApi(
              erro,
              'Não foi possível concluir o envio do arquivo PDF (máx. 10 MB).',
            ),
          });
        })
        .finally(() => setIsSubmitting(false));
    },
    [actorName, modoSimulado, updatePatientAcrossLists],
  );

  const downloadDocument = useCallback(
    async (docId: string, fileName: string): Promise<void> => {
      if (downloadingDocumentId) return;
      setDownloadingDocumentId(docId);
      try {
        if (modoSimulado) {
          const blobSimulado = new Blob(
            [`%PDF-1.4\n% Documento simulado em DEV: ${fileName}\n%%EOF\n`],
            { type: 'application/pdf' },
          );
          downloadBlobFile(blobSimulado, fileName || `documento_${docId}.pdf`);
          setFeedback({
            variant: 'info',
            title: 'Download simulado (DEV)',
            message: `O arquivo ${fileName} foi gerado localmente para pré-visualização.`,
          });
          return;
        }

        const nomeFinal = await baixarDocumentoPdfAutenticadoApi(docId, fileName);
        setFeedback({
          variant: 'info',
          title: 'Download concluído',
          message: `O arquivo ${nomeFinal} foi baixado pelo canal autenticado.`,
        });
      } catch (erro) {
        setFeedback({
          variant: 'danger',
          title: 'Falha ao baixar documento',
          message: extrairMensagemErroApi(
            erro,
            'Não foi possível baixar o arquivo PDF solicitado.',
          ),
        });
      } finally {
        setDownloadingDocumentId(null);
      }
    },
    [downloadingDocumentId, modoSimulado],
  );

  const removeCustomDocument = useCallback(
    (queueId: string, docId: string) => {
      updatePatientAcrossLists(queueId, (item) => ({
        ...item,
        documentos: item.documentos.filter((doc) => doc.id !== docId),
      }));
    },
    [updatePatientAcrossLists],
  );

  const confirmMatch = useCallback(
    (params: MatchConfirmationParams) => {
      const targetPatient = waitingQueue.find((p) => p.id === params.queueId);
      const targetPsych = psychologists.find((p) => p.id === params.psychologistId);
      if (!targetPatient || !targetPsych) return;

      const aplicarLocal = () => {
        setWaitingQueue((prev) => prev.filter((item) => item.id !== params.queueId));
        setPsychologists((prev) =>
          prev.map((psych) =>
            psych.id === params.psychologistId
              ? {
                  ...psych,
                  ocupadas: psych.ocupadas + 1,
                  horariosOcupados: [
                    ...psych.horariosOcupados,
                    { dia: params.day, hora: params.hour },
                  ],
                }
              : psych,
          ),
        );
      };

      if (modoSimulado) {
        aplicarLocal();
        setFeedback({
          variant: 'success',
          title: 'Vínculo registrado em sessão local (DEV)',
          message: `${targetPatient.prontuario} vinculado(a) a ${targetPsych.nome} (${params.day} às ${params.hour}). O registro saiu da fila ativa.`,
        });
        return;
      }

      setIsSubmitting(true);
      void vincularPsicologoFilaApi(params.queueId, {
        idPsicologo: params.psychologistId,
        diaSemana: params.day,
        hora: params.hour,
        tcleConfirmado: params.tcleConfirmed,
      })
        .then(() => {
          aplicarLocal();
          setFeedback({
            variant: 'success',
            title: 'Vínculo confirmado',
            message: `${targetPatient.prontuario} vinculado(a) a ${targetPsych.nome} (${params.day} às ${params.hour}).`,
          });
        })
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao vincular psicólogo',
            message: extrairMensagemErroApi(
              erro,
              'Não foi possível concluir o vínculo do paciente ao psicólogo.',
            ),
          });
        })
        .finally(() => setIsSubmitting(false));
    },
    [modoSimulado, psychologists, waitingQueue],
  );

  const confirmDismiss = useCallback(
    (queueId: string, reason: DismissReason, justification: string) => {
      const target = waitingQueue.find((p) => p.id === queueId);
      if (!target) return;

      const aplicarLocal = () => {
        const timestamp = formatBrDateTime();
        const archived: QueuePatient = {
          ...target,
          desfecho: {
            motivo: reason,
            parecer: justification,
            registradoPor: actorName,
            registradoEm: timestamp,
          },
        };
        setWaitingQueue((prev) => prev.filter((item) => item.id !== queueId));
        setDismissedQueue((prev) => [archived, ...prev]);
      };

      if (modoSimulado) {
        aplicarLocal();
        setFeedback({
          variant: 'info',
          title: 'Desfecho registrado (DEV)',
          message: `${target.prontuario} foi movido para "Saída da fila (Desfecho)" pelo motivo "${reason}".`,
        });
        return;
      }

      setIsSubmitting(true);
      void registrarDesfechoFilaApi(queueId, { motivo: reason, justificativa: justification })
        .then(() => {
          aplicarLocal();
          setFeedback({
            variant: 'info',
            title: 'Desfecho registrado',
            message: `${target.prontuario} foi movido para "Saída da fila (Desfecho)" pelo motivo "${reason}".`,
          });
        })
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao registrar desfecho',
            message: extrairMensagemErroApi(erro, 'Não foi possível registrar o desfecho da fila.'),
          });
        })
        .finally(() => setIsSubmitting(false));
    },
    [actorName, modoSimulado, waitingQueue],
  );

  const reactivateDismissed = useCallback(
    (queueId: string) => {
      const target = dismissedQueue.find((p) => p.id === queueId);
      if (!target) return;

      const aplicarLocal = () => {
        const { desfecho: _removed, ...restored } = target;
        setDismissedQueue((prev) => prev.filter((item) => item.id !== queueId));
        setWaitingQueue((prev) => [restored, ...prev]);
      };

      if (modoSimulado) {
        aplicarLocal();
        setFeedback({
          variant: 'success',
          title: 'Inscrição reativada na fila (DEV)',
          message: `${target.prontuario} retornou para a fila ativa de triagem.`,
        });
        return;
      }

      setIsSubmitting(true);
      void reativarInscricaoFilaApi(queueId)
        .then(() => {
          aplicarLocal();
          setFeedback({
            variant: 'success',
            title: 'Inscrição reativada na fila',
            message: `${target.prontuario} retornou para a fila ativa de triagem.`,
          });
        })
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao reativar inscrição',
            message: extrairMensagemErroApi(
              erro,
              'Não foi possível reativar a inscrição na fila.',
            ),
          });
        })
        .finally(() => setIsSubmitting(false));
    },
    [dismissedQueue, modoSimulado],
  );

  const createPatient = useCallback(
    (input: NewQueuePatientInput) => {
      const montarRegistroLocal = (): QueuePatient => {
        const now = new Date();
        const today = formatBrDate(now);
        const timestamp = formatBrDateTime(now);
        const computedAge = calculateAgeFromBirthDate(input.dataNascimento) ?? 0;

        return {
          id: `DEV-Q-${Date.now()}`,
          prontuario: nextProntuario,
          nome: input.nome,
          cpf: input.cpf,
          rg: input.rg,
          dataNascimento: input.dataNascimento,
          idade: computedAge,
          sexo: input.sexo,
          estadoCivil: input.estadoCivil,
          escolaridade: input.escolaridade,
          profissao: input.profissao,
          trabalhandoAtualmente: input.trabalhandoAtualmente,
          telefone: input.telefone,
          email: input.email,
          endereco: input.endereco,
          responsavelLegal: input.responsavelLegal ?? null,
          contatoEmergencia: input.contatoEmergencia ?? null,
          limitacao: input.limitacao,
          participaProgramaSocial: input.participaProgramaSocial,
          qualProgramaSocial: input.qualProgramaSocial,
          dataInscricao: today,
          carimboDataHora: timestamp,
          origem: input.origem,
          prioridade: input.prioridade,
          urgenciaAguda: input.urgenciaAguda,
          motivoTerapia: input.motivoTerapia,
          maioresQueixas: input.maioresQueixas,
          acompanhamentoAnterior: input.acompanhamentoAnterior,
          diagnosticoSaudeMental: input.diagnosticoSaudeMental,
          preferenciaAtendimento: input.preferenciaAtendimento,
          modalidade: input.modalidade,
          acessoInternetOnline: input.acessoInternetOnline,
          observacoesPaciente: input.observacoesPaciente,
          disponibilidades: input.disponibilidades,
          tcleAssinado: false,
          documentos: [
            {
              id: 'termo_responsabilidade',
              nome: 'Termo de Consentimento Livre e Esclarecido (TCLE)',
              arquivo: null,
              status: 'Pendente',
            },
            {
              id: 'documento_identidade',
              nome: 'Documento de Identidade com Foto (RG/CNH)',
              arquivo: null,
              status: 'Pendente',
            },
            {
              id: 'comprovante_residencia',
              nome: 'Comprovante de Residência Atualizado',
              arquivo: null,
              status: 'Pendente',
            },
          ],
          parecerTriagem: '',
          triagemHistorico: [],
        };
      };

      if (modoSimulado) {
        const created = montarRegistroLocal();
        setWaitingQueue((prev) => [created, ...prev]);
        setFeedback({
          variant: 'success',
          title: 'Paciente cadastrado na fila (DEV)',
          message: `${created.prontuario} adicionado à fila ativa com documentação inicial pendente.`,
        });
        return;
      }

      setIsSubmitting(true);
      void cadastrarPacienteFilaApi(input)
        .then((salvo) => {
          const registro = salvo ?? montarRegistroLocal();
          setWaitingQueue((prev) => [registro, ...prev]);
          setFeedback({
            variant: 'success',
            title: 'Paciente cadastrado na fila',
            message: `${registro.prontuario} adicionado à fila ativa com sucesso.`,
          });
        })
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao cadastrar paciente na fila',
            message: extrairMensagemErroApi(
              erro,
              'Não foi possível cadastrar o paciente na fila de triagem.',
            ),
          });
        })
        .finally(() => setIsSubmitting(false));
    },
    [modoSimulado, nextProntuario],
  );

  return {
    status,
    isLoading: status === 'loading',
    isSubmitting,
    loadError,
    retry,
    waitingQueue,
    dismissedQueue,
    psychologists,
    nextProntuario,
    feedback,
    setFeedback,
    clearFeedback: () => setFeedback(null),
    saveTriage,
    saveRegistration,
    approveDocument,
    revokeDocumentApproval,
    uploadDocument,
    downloadDocument,
    downloadingDocumentId,
    removeCustomDocument,
    confirmMatch,
    confirmDismiss,
    reactivateDismissed,
    createPatient,
  };
}
