import { useCallback, useMemo, useState } from 'react';
import type { AlertVariant } from '../../../shared/components/ui/Alert';
import type { AsyncResourceStatus } from '../../../shared/types/async';
import type { Weekday } from '../../../shared/types/schedule';
import {
  calculateAgeFromBirthDate,
  formatBrDate,
  formatBrDateTime,
} from '../../../shared/utils/date';
import type { PatientRegistrationUpdate } from '../../paciente';
import {
  INITIAL_AVAILABLE_PSYCHOLOGISTS,
  INITIAL_DISMISSED_PATIENTS,
  INITIAL_QUEUE_PATIENTS,
} from '../mocks/triagem';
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
}

export interface MatchConfirmationParams {
  queueId: string;
  psychologistId: string;
  day: Weekday;
  hour: string;
  tcleConfirmed: boolean;
}

/**
 * Custom hook de domínio da Fila de Triagem.
 * Isola o estado em memória e as mutações operacionais da camada visual,
 * preparando a futura substituição pelos endpoints Spring Boot (`triagemService`).
 * Nenhum dado clínico ou de paciente é persistido em `localStorage`.
 */
export function useFilaTriagem(actorName: string) {
  const [waitingQueue, setWaitingQueue] = useState<QueuePatient[]>(() =>
    import.meta.env.DEV ? [...INITIAL_QUEUE_PATIENTS] : [],
  );
  const [dismissedQueue, setDismissedQueue] = useState<QueuePatient[]>(() =>
    import.meta.env.DEV ? [...INITIAL_DISMISSED_PATIENTS] : [],
  );
  const [psychologists, setPsychologists] = useState<AvailablePsychologist[]>(() =>
    import.meta.env.DEV ? [...INITIAL_AVAILABLE_PSYCHOLOGISTS] : [],
  );
  const [status, setStatus] = useState<AsyncResourceStatus>('ready');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<QueueFeedbackBanner | null>(null);

  const retry = useCallback(() => {
    setLoadError(null);
    setStatus('ready');
  }, []);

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
    (queueId: string, newPriority: TriagePriority, notes: string) => {
      const timestamp = formatBrDateTime();
      updatePatientAcrossLists(queueId, (item) => ({
        ...item,
        prioridade: newPriority,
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
            justificativa: notes,
          },
          ...item.triagemHistorico,
        ],
      }));

      setFeedback({
        variant: 'success',
        title: 'Triagem atualizada em sessão local',
        message: `Prioridade definida como "${newPriority}" e parecer técnico registrado por ${actorName}. A persistência definitiva ocorrerá após integração com o backend.`,
      });
    },
    [actorName, updatePatientAcrossLists],
  );

  const saveRegistration = useCallback(
    (queueId: string, updates: PatientRegistrationUpdate) => {
      updatePatientAcrossLists(queueId, (item) => ({
        ...item,
        ...updates,
      }));

      setFeedback({
        variant: 'success',
        title: 'Dados cadastrais atualizados (sessão local)',
        message: `As informações cadastrais de ${updates.nome} foram atualizadas por ${actorName}.`,
      });
    },
    [actorName, updatePatientAcrossLists],
  );

  const approveDocument = useCallback(
    (queueId: string, docId: string) => {
      const timestamp = formatBrDateTime();
      updatePatientAcrossLists(queueId, (item) => ({
        ...item,
        tcleAssinado: docId === 'termo_responsabilidade' ? true : item.tcleAssinado,
        documentos: item.documentos.map((doc) =>
          doc.id === docId
            ? {
                ...doc,
                status: 'Aprovado' as const,
                arquivo: doc.arquivo ?? `${doc.id}_validado.pdf`,
                aprovadoPor: actorName,
                aprovadoEm: timestamp,
              }
            : doc,
        ),
      }));
    },
    [actorName, updatePatientAcrossLists],
  );

  const revokeDocumentApproval = useCallback(
    (queueId: string, docId: string) => {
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
    },
    [updatePatientAcrossLists],
  );

  const uploadDocument = useCallback(
    (queueId: string, payload: DocumentUploadPayload) => {
      const timestamp = formatBrDateTime();
      updatePatientAcrossLists(queueId, (item) => {
        const existingStandardDoc = item.documentos.find((doc) => doc.id === payload.docTypeId);

        if (existingStandardDoc) {
          return {
            ...item,
            tcleAssinado:
              payload.docTypeId === 'termo_responsabilidade' ? true : item.tcleAssinado,
            documentos: item.documentos.map((doc) =>
              doc.id === payload.docTypeId
                ? {
                    ...doc,
                    arquivo: payload.fileName,
                    status: payload.docTypeId === 'termo_responsabilidade' ? 'Assinado' : 'Anexado',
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
          tcleAssinado: payload.docTypeId === 'termo_responsabilidade' ? true : item.tcleAssinado,
          documentos: [
            ...item.documentos,
            {
              id: `${payload.docTypeId}_${Date.now()}`,
              nome: payload.docLabel,
              arquivo: payload.fileName,
              status: payload.docTypeId === 'termo_responsabilidade' ? 'Assinado' : 'Anexado',
              enviadoPor: actorName,
              enviadoEm: timestamp,
              custom: true,
            },
          ],
        };
      });

      setFeedback({
        variant: 'success',
        title: 'Documento anexado',
        message: `"${payload.docLabel}" (${payload.fileName}) anexado por ${actorName}.`,
      });
    },
    [actorName, updatePatientAcrossLists],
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

      setFeedback({
        variant: 'success',
        title: 'Vínculo registrado em sessão local',
        message: `${targetPatient.prontuario} vinculado(a) a ${targetPsych.nome} (${params.day} às ${params.hour}). O registro saiu da fila ativa.`,
      });
    },
    [waitingQueue, psychologists],
  );

  const confirmDismiss = useCallback(
    (queueId: string, reason: DismissReason, justification: string) => {
      const target = waitingQueue.find((p) => p.id === queueId);
      if (!target) return;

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

      setFeedback({
        variant: 'info',
        title: 'Desfecho registrado',
        message: `${target.prontuario} foi movido para "Saída da fila (Desfecho)" pelo motivo "${reason}".`,
      });
    },
    [actorName, waitingQueue],
  );

  const reactivateDismissed = useCallback(
    (queueId: string) => {
      const target = dismissedQueue.find((p) => p.id === queueId);
      if (!target) return;

      const { desfecho: _removed, ...restored } = target;
      setDismissedQueue((prev) => prev.filter((item) => item.id !== queueId));
      setWaitingQueue((prev) => [restored, ...prev]);

      setFeedback({
        variant: 'success',
        title: 'Inscrição reativada na fila',
        message: `${target.prontuario} retornou para a fila ativa de triagem.`,
      });
    },
    [dismissedQueue],
  );

  const createPatient = useCallback(
    (input: NewQueuePatientInput) => {
      const now = new Date();
      const today = formatBrDate(now);
      const timestamp = formatBrDateTime(now);
      const computedAge = calculateAgeFromBirthDate(input.dataNascimento) ?? 0;

      const created: QueuePatient = {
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

      setWaitingQueue((prev) => [created, ...prev]);
      setFeedback({
        variant: 'success',
        title: 'Paciente cadastrado na fila (sessão local)',
        message: `${created.prontuario} adicionado à fila ativa com documentação inicial pendente.`,
      });
    },
    [nextProntuario],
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
    removeCustomDocument,
    confirmMatch,
    confirmDismiss,
    reactivateDismissed,
    createPatient,
  };
}
