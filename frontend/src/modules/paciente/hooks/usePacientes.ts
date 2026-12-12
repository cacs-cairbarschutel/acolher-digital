import { useCallback, useEffect, useState } from 'react';
import {
  baixarDocumentoPdfAutenticadoApi,
  enviarDocumentoPdfApi,
  validarDocumentoApi,
} from '../../../shared/api/documentosServico';
import { ApiError } from '../../../shared/api/httpClient';
import type { AlertVariant } from '../../../shared/components/ui/Alert';
import type { AsyncResourceStatus } from '../../../shared/types/async';
import { formatBrDateTime } from '../../../shared/utils/date';
import { downloadBlobFile } from '../../../shared/utils/download';
import { INITIAL_ACTIVE_PATIENTS, INITIAL_PATIENT_PSYCHOLOGISTS } from '../mocks/pacientes';
import {
  atualizarCadastroPacienteApi,
  listarPacientesAtivosApi,
  listarPsicologosOpcoesApi,
  reativarPacienteApi,
  registrarDesfechoPacienteApi,
  registrarEvolucaoSessaoApi,
  registrarSessaoExtraApi,
  remanejarPacienteApi,
} from '../services/pacienteServico';
import type {
  ActivePatient,
  ExtraSessionRequest,
  PatientDocumentUploadPayload,
  PatientPsychologistOption,
  PatientRegistrationUpdate,
  ReassignPatientPayload,
  RegisterPatientOutcomePayload,
  SaveSessionEvolutionPayload,
} from '../types/paciente';
import {
  contarSessoesRealizadas,
  findScheduleConflict,
  formatFixedScheduleSlot,
  getPsychologistOccupiedCount,
} from '../utils/pacientes';

export interface PatientFeedbackBanner {
  variant: AlertVariant;
  title: string;
  message: string;
}

function extrairMensagemErroApi(erro: unknown, fallback: string): string {
  return erro instanceof ApiError ? erro.message : fallback;
}

/**
 * Custom hook de domínio da tela Pacientes (`/pacientes`).
 * Integra com `pacienteServico` via `apiClient` em sessões reais autenticadas e mantém
 * fallback sintético em memória exclusivamente para sessões DEV simuladas (`import.meta.env.DEV`).
 * Nenhum dado clínico ou de paciente é persistido em `localStorage`.
 */
export function usePacientes(actorName: string, isSimulatedDev = import.meta.env.DEV) {
  const modoSimulado = import.meta.env.DEV && isSimulatedDev;

  const [patients, setPatients] = useState<ActivePatient[]>(() =>
    modoSimulado ? [...INITIAL_ACTIVE_PATIENTS] : [],
  );
  const [psychologists, setPsychologists] = useState<PatientPsychologistOption[]>(() =>
    modoSimulado ? [...INITIAL_PATIENT_PSYCHOLOGISTS] : [],
  );
  const [extraSessionRequests, setExtraSessionRequests] = useState<ExtraSessionRequest[]>([]);
  const [status, setStatus] = useState<AsyncResourceStatus>(modoSimulado ? 'ready' : 'loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [downloadingDocumentId, setDownloadingDocumentId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<PatientFeedbackBanner | null>(null);

  const carregarPacientes = useCallback(async () => {
    if (modoSimulado) {
      setLoadError(null);
      setStatus('ready');
      return;
    }

    setStatus('loading');
    setLoadError(null);
    try {
      const [listaPacientes, listaProfissionais] = await Promise.all([
        listarPacientesAtivosApi(),
        listarPsicologosOpcoesApi().catch(() => [] as PatientPsychologistOption[]),
      ]);
      setPatients(listaPacientes);
      setPsychologists(listaProfissionais);
      setStatus('ready');
    } catch (erro) {
      setLoadError(
        extrairMensagemErroApi(
          erro,
          'Não foi possível carregar os pacientes a partir do servidor.',
        ),
      );
      setStatus('error');
    }
  }, [modoSimulado]);

  useEffect(() => {
    if (!modoSimulado) {
      void carregarPacientes();
    }
  }, [carregarPacientes, modoSimulado]);

  const retry = useCallback(() => {
    void carregarPacientes();
  }, [carregarPacientes]);

  const clearFeedback = useCallback(() => setFeedback(null), []);

  const updatePatient = useCallback(
    (patientId: string, updater: (item: ActivePatient) => ActivePatient) => {
      setPatients((prev) => prev.map((item) => (item.id === patientId ? updater(item) : item)));
    },
    [],
  );

  const saveRegistration = useCallback(
    (patientId: string, updates: PatientRegistrationUpdate) => {
      const target = patients.find((item) => item.id === patientId);
      if (modoSimulado) {
        updatePatient(patientId, (item) => ({ ...item, ...updates }));
        setFeedback({
          variant: 'success',
          title: 'Dados cadastrais atualizados (DEV)',
          message: `As informações cadastrais de ${updates.nome || target?.nome || 'paciente'} foram salvas com sucesso.`,
        });
        return;
      }

      setIsSubmitting(true);
      void atualizarCadastroPacienteApi(patientId, updates)
        .then(() => {
          updatePatient(patientId, (item) => ({ ...item, ...updates }));
          setFeedback({
            variant: 'success',
            title: 'Dados cadastrais atualizados',
            message: `As informações cadastrais de ${updates.nome || target?.nome || 'paciente'} foram salvas com sucesso.`,
          });
        })
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao salvar cadastro',
            message: extrairMensagemErroApi(
              erro,
              'Não foi possível salvar as alterações cadastrais.',
            ),
          });
        })
        .finally(() => setIsSubmitting(false));
    },
    [modoSimulado, patients, updatePatient],
  );

  const saveSessionEvolution = useCallback(
    (payload: SaveSessionEvolutionPayload) => {
      const target = patients.find((item) => item.id === payload.patientId);
      if (!target) return;

      const aplicarLocal = () => {
        const timestamp = formatBrDateTime();
        updatePatient(payload.patientId, (item) => {
          const existingIndex = item.historicoSessoes.findIndex((h) => h.numero === payload.numero);
          const previousEntry = existingIndex !== -1 ? item.historicoSessoes[existingIndex] : null;

          // RN-08: Retificação cria nova versão preservando integralmente a versão anterior
          const versoesAnteriores = previousEntry
            ? [
                ...(previousEntry.versoesAnteriores ?? []),
                {
                  versao: previousEntry.versao ?? 1,
                  data: previousEntry.data,
                  presenca: previousEntry.presenca,
                  autor: previousEntry.autor,
                  relato: previousEntry.relato,
                  anamnese: previousEntry.anamnese,
                  retificadoEm: timestamp,
                  justificativa:
                    payload.justificativaRetificacao?.trim() || 'Retificação registrada',
                },
              ]
            : undefined;

          const nextEntry = {
            numero: payload.numero,
            data: payload.data.trim(),
            presenca: payload.presenca,
            autor: actorName,
            relato: payload.relato.trim(),
            versao: previousEntry ? (previousEntry.versao ?? 1) + 1 : 1,
            overrideSequencia: Boolean(
              payload.justificativaOverride || previousEntry?.overrideSequencia,
            ),
            justificativaOverride:
              payload.justificativaOverride?.trim() || previousEntry?.justificativaOverride,
            justificativaRetificacao: previousEntry
              ? payload.justificativaRetificacao?.trim()
              : undefined,
            retificadoEm: previousEntry ? timestamp : undefined,
            versoesAnteriores,
            ...(payload.numero === 1 && payload.anamnese?.trim()
              ? { anamnese: payload.anamnese.trim() }
              : {}),
          };

          const nextHistory =
            existingIndex !== -1
              ? item.historicoSessoes.map((h, idx) => (idx === existingIndex ? nextEntry : h))
              : [...item.historicoSessoes, nextEntry];

          const ordered = [...nextHistory].sort((a, b) => a.numero - b.numero);
          let consecutiveAbsences = 0;
          for (let i = ordered.length - 1; i >= 0; i -= 1) {
            if (ordered[i].presenca !== 'Presente') {
              consecutiveAbsences += 1;
            } else {
              break;
            }
          }

          // RN-15: Apenas sessões com presença confirmada (REALIZADA) avançam o ciclo de 12 sessões
          const nextCompleted = Math.min(item.totalSessoes, contarSessoesRealizadas(ordered));

          return {
            ...item,
            historicoSessoes: nextHistory,
            sessoesConcluidas: nextCompleted,
            faltasConsecutivas: consecutiveAbsences,
            relatoPendente: false,
            anamnese:
              payload.numero === 1 && payload.anamnese?.trim()
                ? payload.anamnese.trim()
                : item.anamnese,
          };
        });
      };

      if (modoSimulado) {
        aplicarLocal();
        setFeedback({
          variant: payload.presenca === 'Presente' ? 'success' : 'warning',
          title: payload.justificativaRetificacao
            ? `Retificação da Sessão ${payload.numero} salva`
            : `Sessão ${payload.numero} salva`,
          message: `Evolução de ${target.nome} (${payload.presenca}) registrada por ${actorName}.`,
        });
        return;
      }

      setIsSubmitting(true);
      void registrarEvolucaoSessaoApi(payload)
        .then(() => {
          aplicarLocal();
          setFeedback({
            variant: payload.presenca === 'Presente' ? 'success' : 'warning',
            title: payload.justificativaRetificacao
              ? `Retificação da Sessão ${payload.numero} salva`
              : `Sessão ${payload.numero} salva`,
            message: `Evolução de ${target.nome} (${payload.presenca}) registrada por ${actorName}.`,
          });
        })
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao salvar evolução clínica',
            message: extrairMensagemErroApi(
              erro,
              'Não foi possível salvar a evolução clínica no prontuário.',
            ),
          });
        })
        .finally(() => setIsSubmitting(false));
    },
    [actorName, modoSimulado, patients, updatePatient],
  );

  const addExtraSessionDirect = useCallback(
    (patientId: string) => {
      const target = patients.find((item) => item.id === patientId);
      if (!target) return;
      const nextTotal = target.totalSessoes + 1;

      const aplicarLocal = () => {
        updatePatient(patientId, (item) => ({
          ...item,
          totalSessoes: item.totalSessoes + 1,
          status:
            item.status === 'Concluído' && item.sessoesConcluidas < item.totalSessoes + 1
              ? 'Ativo'
              : item.status,
        }));
      };

      if (modoSimulado) {
        aplicarLocal();
        setFeedback({
          variant: 'success',
          title: 'Sessão adicionada ao ciclo',
          message: `Ciclo de ${target.nome} ampliado para ${nextTotal} sessões por ${actorName}.`,
        });
        return;
      }

      setIsSubmitting(true);
      void registrarSessaoExtraApi(patientId)
        .then(() => {
          aplicarLocal();
          setFeedback({
            variant: 'success',
            title: 'Sessão adicionada ao ciclo',
            message: `Ciclo de ${target.nome} ampliado para ${nextTotal} sessões por ${actorName}.`,
          });
        })
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao ampliar ciclo',
            message: extrairMensagemErroApi(
              erro,
              'Não foi possível adicionar sessão extra ao ciclo.',
            ),
          });
        })
        .finally(() => setIsSubmitting(false));
    },
    [actorName, modoSimulado, patients, updatePatient],
  );

  const requestExtraSession = useCallback(
    (patientId: string, justificativa: string) => {
      const target = patients.find((item) => item.id === patientId);
      if (!target) return;

      const aplicarLocal = () => {
        const timestamp = formatBrDateTime();
        setExtraSessionRequests((prev) => [
          {
            id: `ext-${Date.now()}`,
            patientId,
            requestedBy: actorName,
            incremento: 1,
            justificativa: justificativa.trim(),
            status: 'Aguardando aprovação',
            createdAt: timestamp,
          },
          ...prev,
        ]);
      };

      if (modoSimulado) {
        aplicarLocal();
        setFeedback({
          variant: 'info',
          title: 'Solicitação enviada à Coordenação Técnica',
          message: `Pedido de acréscimo de +1 sessão para ${target.nome} registrado para análise técnica.`,
        });
        return;
      }

      setIsSubmitting(true);
      void registrarSessaoExtraApi(patientId, justificativa)
        .then(() => {
          aplicarLocal();
          setFeedback({
            variant: 'info',
            title: 'Solicitação enviada à Coordenação Técnica',
            message: `Pedido de acréscimo de +1 sessão para ${target.nome} registrado para análise técnica.`,
          });
        })
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao solicitar sessão extra',
            message: extrairMensagemErroApi(
              erro,
              'Não foi possível enviar a solicitação de sessão extra.',
            ),
          });
        })
        .finally(() => setIsSubmitting(false));
    },
    [actorName, modoSimulado, patients],
  );

  const approveDocument = useCallback(
    (patientId: string, docId: string) => {
      const aplicarLocal = () => {
        const timestamp = formatBrDateTime();
        updatePatient(patientId, (item) => {
          const nextDocs = item.documentos.map((doc) =>
            doc.id === docId
              ? {
                  ...doc,
                  status: 'Aprovado' as const,
                  statusDocumento:
                    doc.id === 'termo_responsabilidade' || doc.tipoArquivo === 'TCLE'
                      ? ('ASSINADO' as const)
                      : (doc.statusDocumento ?? ('VIGENTE' as const)),
                  aprovadoPor: actorName,
                  aprovadoEm: timestamp,
                }
              : doc,
          );
          const tcleDoc = nextDocs.find((d) => d.id === 'termo_responsabilidade');
          return {
            ...item,
            documentos: nextDocs,
            tcleAssinado: tcleDoc ? tcleDoc.status === 'Aprovado' : item.tcleAssinado,
          };
        });
      };

      if (modoSimulado) {
        aplicarLocal();
        setFeedback({
          variant: 'success',
          title: 'Documento validado',
          message: `Conferência documental validada por ${actorName}.`,
        });
        return;
      }

      void validarDocumentoApi(docId, true)
        .then(() => {
          aplicarLocal();
          setFeedback({
            variant: 'success',
            title: 'Documento validado',
            message: `Conferência documental validada por ${actorName}.`,
          });
        })
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao validar documento',
            message: extrairMensagemErroApi(erro, 'Não foi possível validar o documento.'),
          });
        });
    },
    [actorName, modoSimulado, updatePatient],
  );

  const revokeDocumentApproval = useCallback(
    (patientId: string, docId: string) => {
      const aplicarLocal = () => {
        updatePatient(patientId, (item) => {
          const nextDocs = item.documentos.map((doc) =>
            doc.id === docId
              ? {
                  ...doc,
                  status: doc.arquivo ? ('Anexado' as const) : ('Pendente' as const),
                  aprovadoPor: null,
                  aprovadoEm: null,
                }
              : doc,
          );
          const tcleDoc = nextDocs.find((d) => d.id === 'termo_responsabilidade');
          return {
            ...item,
            documentos: nextDocs,
            tcleAssinado: tcleDoc
              ? tcleDoc.status === 'Aprovado' || tcleDoc.statusDocumento === 'ASSINADO'
              : item.tcleAssinado,
          };
        });
      };

      if (modoSimulado) {
        aplicarLocal();
        setFeedback({
          variant: 'info',
          title: 'Documento retornado para análise',
          message: 'A aprovação anterior foi revogada para nova conferência documental.',
        });
        return;
      }

      void validarDocumentoApi(docId, false)
        .then(() => {
          aplicarLocal();
          setFeedback({
            variant: 'info',
            title: 'Documento retornado para análise',
            message: 'A aprovação anterior foi revogada para nova conferência documental.',
          });
        })
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao reavaliar documento',
            message: extrairMensagemErroApi(erro, 'Não foi possível reavaliar o documento.'),
          });
        });
    },
    [modoSimulado, updatePatient],
  );

  const uploadDocument = useCallback(
    (patientId: string, payload: PatientDocumentUploadPayload) => {
      const ehTcle = payload.docTypeId === 'termo_responsabilidade' || payload.tipoArquivo === 'TCLE';
      const tipoArquivo = payload.tipoArquivo ?? (ehTcle ? 'TCLE' : 'FICHA_CADASTRAL');
      const statusDocumento = payload.statusDocumento ?? (ehTcle ? 'ASSINADO' : 'VIGENTE');

      const aplicarLocal = (idSalvo?: string) => {
        const timestamp = formatBrDateTime();
        updatePatient(patientId, (item) => {
          const existingIndex =
            payload.docTypeId !== 'outro'
              ? item.documentos.findIndex((doc) => doc.id === payload.docTypeId)
              : -1;

          const nextTcleAssinado =
            ehTcle && statusDocumento === 'ASSINADO' ? true : item.tcleAssinado;

          if (existingIndex !== -1) {
            const nextDocs = item.documentos.map((doc, idx) =>
              idx === existingIndex
                ? {
                    ...doc,
                    id: idSalvo ?? doc.id,
                    arquivo: payload.fileName,
                    status: statusDocumento === 'ASSINADO' ? ('Assinado' as const) : ('Anexado' as const),
                    tipoArquivo,
                    statusDocumento,
                    tamanhoBytes: payload.arquivo?.size ?? doc.tamanhoBytes,
                    enviadoPor: actorName,
                    enviadoEm: timestamp,
                    aprovadoPor: null,
                    aprovadoEm: null,
                  }
                : doc,
            );
            return { ...item, tcleAssinado: nextTcleAssinado, documentos: nextDocs };
          }

          const newDocId =
            idSalvo ??
            (payload.docTypeId === 'outro' ? `doc_custom_${Date.now()}` : payload.docTypeId);

          return {
            ...item,
            tcleAssinado: nextTcleAssinado,
            documentos: [
              ...item.documentos,
              {
                id: newDocId,
                nome: payload.docLabel,
                arquivo: payload.fileName,
                status: statusDocumento === 'ASSINADO' ? ('Assinado' as const) : ('Anexado' as const),
                tipoArquivo,
                statusDocumento,
                tamanhoBytes: payload.arquivo?.size,
                enviadoPor: actorName,
                enviadoEm: timestamp,
                aprovadoPor: null,
                aprovadoEm: null,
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
          message: `${payload.docLabel} (${payload.fileName}) anexado por ${actorName}.`,
        });
        return;
      }

      setIsSubmitting(true);
      void enviarDocumentoPdfApi({
        arquivo: payload.arquivo,
        tituloArquivo: payload.fileName,
        tipoArquivo,
        statusDocumento,
        idPaciente: patientId,
      })
        .then((salvo) => {
          aplicarLocal(salvo?.idArquivo || undefined);
          setFeedback({
            variant: 'success',
            title:
              statusDocumento === 'ASSINADO'
                ? 'Versão assinada anexada'
                : 'Documento PDF anexado',
            message: `${payload.docLabel} (${payload.fileName}) enviado com sucesso por ${actorName}.`,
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
    [actorName, modoSimulado, updatePatient],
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
    (patientId: string, docId: string) => {
      updatePatient(patientId, (item) => ({
        ...item,
        documentos: item.documentos.filter((doc) => doc.id !== docId),
      }));

      setFeedback({
        variant: 'info',
        title: 'Documento removido',
        message: 'O documento complementar foi removido do prontuário.',
      });
    },
    [updatePatient],
  );

  const reassignPatient = useCallback(
    (payload: ReassignPatientPayload): string | null => {
      const target = patients.find((item) => item.id === payload.patientId);
      if (!target || target.status !== 'Ativo') {
        return 'Apenas pacientes com status Ativo podem ser remanejados.';
      }

      const targetPsych = psychologists.find((psych) => psych.nome === payload.psicologo);
      if (!targetPsych) {
        return 'Selecione um psicólogo voluntário válido.';
      }

      // RN-13: Menores de até 15 anos só podem ser acompanhados na modalidade Presencial
      if (target.idade <= 15 && !targetPsych.modalidades.includes('Presencial')) {
        return 'Pacientes com até 15 anos só podem ser remanejados para psicólogos que atendam presencialmente (RN-13).';
      }

      if (payload.psicologo !== target.psicologo) {
        const occupied = getPsychologistOccupiedCount(patients, payload.psicologo, target.id);
        if (occupied >= targetPsych.limite) {
          return `${payload.psicologo} já atingiu o limite de ${targetPsych.limite} vagas simultâneas.`;
        }
      }

      const conflict = findScheduleConflict(
        patients,
        payload.psicologo,
        payload.dia,
        payload.hora,
        target.id,
      );
      if (conflict) {
        return `Choque de horário: ${payload.psicologo} já atende ${conflict.nome} em ${payload.dia} às ${payload.hora}.`;
      }

      const nextSlotText = formatFixedScheduleSlot(payload.dia, payload.hora);
      const aplicarLocal = () => {
        updatePatient(payload.patientId, (item) => ({
          ...item,
          psicologo: payload.psicologo,
          diaFixo: payload.dia,
          horaFixa: payload.hora,
          diaHorario: nextSlotText,
        }));
      };

      if (modoSimulado) {
        aplicarLocal();
        setFeedback({
          variant: 'success',
          title: 'Remanejamento concluído (DEV)',
          message: `${target.nome} atualizado(a) para ${payload.psicologo} (${nextSlotText}) por ${actorName}.`,
        });
        return null;
      }

      setIsSubmitting(true);
      void remanejarPacienteApi(payload)
        .then(() => {
          aplicarLocal();
          setFeedback({
            variant: 'success',
            title: 'Remanejamento concluído',
            message: `${target.nome} atualizado(a) para ${payload.psicologo} (${nextSlotText}) por ${actorName}.`,
          });
        })
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao remanejar paciente',
            message: extrairMensagemErroApi(erro, 'Não foi possível concluir o remanejamento.'),
          });
        })
        .finally(() => setIsSubmitting(false));

      return null;
    },
    [actorName, modoSimulado, patients, psychologists, updatePatient],
  );

  const registerOutcome = useCallback(
    (payload: RegisterPatientOutcomePayload) => {
      const target = patients.find((item) => item.id === payload.patientId);
      if (!target) return;

      const aplicarLocal = () => {
        const timestamp = formatBrDateTime();
        const notes = payload.observacao?.trim() || undefined;

        if (payload.tipo === 'Arquivar') {
          updatePatient(payload.patientId, (item) => ({
            ...item,
            status: 'Arquivado',
            diaHorario: '—',
            arquivadoData: timestamp,
            arquivadoRegistradoPor: actorName,
            arquivadoObservacao: notes,
          }));
          setFeedback({
            variant: 'info',
            title: 'Prontuário arquivado sob custódia legal',
            message: `${target.nome} foi movido(a) para Arquivado (guarda mínima de 5 anos — CFP/LGPD) por ${actorName}.`,
          });
          return;
        }

        if (payload.tipo === 'RetornarFila') {
          setPatients((prev) => prev.filter((item) => item.id !== payload.patientId));
          setFeedback({
            variant: 'info',
            title: 'Paciente retornado à Fila de Triagem',
            message: `${target.nome} foi desligado(a) do vínculo anterior com ${target.psicologo} e encaminhado(a) de volta à fila por ${actorName}.`,
          });
          return;
        }

        if (payload.tipo === 'Concluído') {
          updatePatient(payload.patientId, (item) => ({
            ...item,
            status: 'Concluído',
            diaHorario: '—',
            altaData: timestamp,
            altaRegistradaPor: actorName,
            altaObservacao: notes,
          }));
          setFeedback({
            variant: 'success',
            title: 'Ciclo concluído (alta clínica)',
            message: `${target.nome} recebeu alta por ${actorName} e a vaga de ${target.psicologo} foi liberada.`,
          });
          return;
        }

        const reasonMap: Record<string, string> = {
          Desistência: 'Desistência informada pelo paciente',
          'Encaminhamento Externo': 'Encaminhamento externo para CAPS / Rede Pública',
          'Impossibilidade de Contato': 'Impossibilidade de contato após tentativas',
        };

        const finalReason =
          payload.tipo === 'Interrompido'
            ? payload.motivoInterrupcao || 'Interrupção de acompanhamento'
            : (reasonMap[payload.tipo] ?? payload.tipo);

        updatePatient(payload.patientId, (item) => ({
          ...item,
          status: 'Interrompido',
          diaHorario: '—',
          interrupcaoMotivo: finalReason,
          interrupcaoJustificativa: notes,
          interrupcaoData: timestamp,
          interrupcaoRegistradaPor: actorName,
        }));

        setFeedback({
          variant: 'warning',
          title: 'Desfecho registrado',
          message: `${target.nome} movido(a) para Interrompido (${finalReason}) por ${actorName}.`,
        });
      };

      if (modoSimulado) {
        aplicarLocal();
        return;
      }

      setIsSubmitting(true);
      void registrarDesfechoPacienteApi(payload)
        .then(() => {
          aplicarLocal();
        })
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao registrar desfecho',
            message: extrairMensagemErroApi(
              erro,
              'Não foi possível registrar o desfecho do paciente.',
            ),
          });
        })
        .finally(() => setIsSubmitting(false));
    },
    [actorName, modoSimulado, patients, updatePatient],
  );

  const reactivatePatient = useCallback(
    (patientId: string) => {
      const target = patients.find((item) => item.id === patientId);
      if (!target || target.status !== 'Interrompido') return;

      const psych = psychologists.find((item) => item.nome === target.psicologo);
      if (psych) {
        const occupied = getPsychologistOccupiedCount(patients, target.psicologo, target.id);
        if (occupied >= psych.limite) {
          setFeedback({
            variant: 'warning',
            title: 'Psicólogo sem vaga livre',
            message: `${target.psicologo} atingiu o limite de ${psych.limite} vagas simultâneas. Remaneje ou libere uma vaga antes de reativar.`,
          });
          return;
        }
      }

      const aplicarLocal = () => {
        updatePatient(patientId, (item) => ({
          ...item,
          status: 'Ativo',
          faltasConsecutivas: 0,
          diaHorario:
            item.diaFixo && item.horaFixa
              ? formatFixedScheduleSlot(item.diaFixo, item.horaFixa)
              : 'A reagendar',
          interrupcaoMotivo: undefined,
          interrupcaoJustificativa: undefined,
          interrupcaoData: undefined,
          interrupcaoRegistradaPor: undefined,
        }));
      };

      if (modoSimulado) {
        aplicarLocal();
        setFeedback({
          variant: 'success',
          title: 'Paciente reativado (DEV)',
          message: `${target.nome} voltou ao status Ativo com ${target.psicologo} por ${actorName}.`,
        });
        return;
      }

      setIsSubmitting(true);
      void reativarPacienteApi(patientId)
        .then(() => {
          aplicarLocal();
          setFeedback({
            variant: 'success',
            title: 'Paciente reativado',
            message: `${target.nome} voltou ao status Ativo com ${target.psicologo} por ${actorName}.`,
          });
        })
        .catch((erro) => {
          setFeedback({
            variant: 'danger',
            title: 'Erro ao reativar paciente',
            message: extrairMensagemErroApi(erro, 'Não foi possível reativar o paciente.'),
          });
        })
        .finally(() => setIsSubmitting(false));
    },
    [actorName, modoSimulado, patients, psychologists, updatePatient],
  );

  return {
    status,
    isLoading: status === 'loading',
    isSubmitting,
    loadError,
    retry,
    patients,
    psychologists,
    extraSessionRequests,
    feedback,
    setFeedback,
    clearFeedback,
    saveRegistration,
    saveSessionEvolution,
    addExtraSessionDirect,
    requestExtraSession,
    approveDocument,
    revokeDocumentApproval,
    uploadDocument,
    downloadDocument,
    downloadingDocumentId,
    removeCustomDocument,
    reassignPatient,
    registerOutcome,
    reactivatePatient,
  };
}
