import { useCallback, useState } from 'react';
import type { AlertVariant } from '../../../shared/components/ui/Alert';
import type { AsyncResourceStatus } from '../../../shared/types/async';
import { formatBrDateTime } from '../../../shared/utils/date';
import { INITIAL_ACTIVE_PATIENTS, INITIAL_PATIENT_PSYCHOLOGISTS } from '../mocks/pacientes';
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
  findScheduleConflict,
  formatFixedScheduleSlot,
  getPsychologistOccupiedCount,
} from '../utils/pacientes';

export interface PatientFeedbackBanner {
  variant: AlertVariant;
  title: string;
  message: string;
}

/**
 * Custom hook de domínio da tela Pacientes (`/pacientes`).
 * Isola o estado em memória e todas as mutações clínicas e administrativas
 * (cadastro, evolução, ciclo de sessões, documentação, remanejamento, desfecho e reativação).
 * Nenhum dado clínico ou de paciente é persistido em `localStorage`.
 */
export function usePacientes(actorName: string) {
  const [patients, setPatients] = useState<ActivePatient[]>(() =>
    import.meta.env.DEV ? [...INITIAL_ACTIVE_PATIENTS] : [],
  );
  const [psychologists] = useState<PatientPsychologistOption[]>(() =>
    import.meta.env.DEV ? [...INITIAL_PATIENT_PSYCHOLOGISTS] : [],
  );
  const [extraSessionRequests, setExtraSessionRequests] = useState<ExtraSessionRequest[]>([]);
  const [status, setStatus] = useState<AsyncResourceStatus>('ready');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<PatientFeedbackBanner | null>(null);

  const retry = useCallback(() => {
    setLoadError(null);
    setStatus('ready');
  }, []);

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
      updatePatient(patientId, (item) => ({ ...item, ...updates }));
      setFeedback({
        variant: 'success',
        title: 'Dados cadastrais atualizados',
        message: `As informações cadastrais de ${updates.nome || target?.nome || 'paciente'} foram salvas com sucesso.`,
      });
    },
    [patients, updatePatient],
  );

  const saveSessionEvolution = useCallback(
    (payload: SaveSessionEvolutionPayload) => {
      const target = patients.find((item) => item.id === payload.patientId);
      if (!target) return;

      updatePatient(payload.patientId, (item) => {
        const nextEntry = {
          numero: payload.numero,
          data: payload.data.trim(),
          presenca: payload.presenca,
          autor: actorName,
          relato: payload.relato.trim(),
          ...(payload.numero === 1 && payload.anamnese?.trim()
            ? { anamnese: payload.anamnese.trim() }
            : {}),
        };

        const existingIndex = item.historicoSessoes.findIndex((h) => h.numero === payload.numero);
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

        const maxRecorded = ordered.reduce((max, entry) => Math.max(max, entry.numero), 0);
        const nextCompleted = Math.min(
          item.totalSessoes,
          Math.max(item.sessoesConcluidas, maxRecorded, ordered.length),
        );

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

      setFeedback({
        variant: payload.presenca === 'Presente' ? 'success' : 'warning',
        title: `Sessão ${payload.numero} salva`,
        message: `Evolução de ${target.nome} (${payload.presenca}) registrada por ${actorName}.`,
      });
    },
    [actorName, patients, updatePatient],
  );

  const addExtraSessionDirect = useCallback(
    (patientId: string) => {
      const target = patients.find((item) => item.id === patientId);
      if (!target) return;
      const nextTotal = target.totalSessoes + 1;

      updatePatient(patientId, (item) => ({
        ...item,
        totalSessoes: item.totalSessoes + 1,
        status:
          item.status === 'Concluído' && item.sessoesConcluidas < item.totalSessoes + 1
            ? 'Ativo'
            : item.status,
      }));

      setFeedback({
        variant: 'success',
        title: 'Sessão adicionada ao ciclo',
        message: `Ciclo de ${target.nome} ampliado para ${nextTotal} sessões por ${actorName}.`,
      });
    },
    [actorName, patients, updatePatient],
  );

  const requestExtraSession = useCallback(
    (patientId: string, justificativa: string) => {
      const target = patients.find((item) => item.id === patientId);
      if (!target) return;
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

      setFeedback({
        variant: 'info',
        title: 'Solicitação enviada à Coordenação Técnica',
        message: `Pedido de acréscimo de +1 sessão para ${target.nome} registrado para análise técnica.`,
      });
    },
    [actorName, patients],
  );

  const approveDocument = useCallback(
    (patientId: string, docId: string) => {
      const timestamp = formatBrDateTime();
      updatePatient(patientId, (item) => {
        const nextDocs = item.documentos.map((doc) =>
          doc.id === docId
            ? {
                ...doc,
                status: 'Aprovado' as const,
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

      setFeedback({
        variant: 'success',
        title: 'Documento aprovado',
        message: `Conferência documental validada por ${actorName}.`,
      });
    },
    [actorName, updatePatient],
  );

  const revokeDocumentApproval = useCallback(
    (patientId: string, docId: string) => {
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
          tcleAssinado: tcleDoc ? tcleDoc.status === 'Aprovado' : item.tcleAssinado,
        };
      });

      setFeedback({
        variant: 'info',
        title: 'Documento retornado para análise',
        message: 'A aprovação anterior foi revogada para nova conferência documental.',
      });
    },
    [updatePatient],
  );

  const uploadDocument = useCallback(
    (patientId: string, payload: PatientDocumentUploadPayload) => {
      const timestamp = formatBrDateTime();
      updatePatient(patientId, (item) => {
        const existingIndex =
          payload.docTypeId !== 'outro'
            ? item.documentos.findIndex((doc) => doc.id === payload.docTypeId)
            : -1;

        if (existingIndex !== -1) {
          const nextDocs = item.documentos.map((doc, idx) =>
            idx === existingIndex
              ? {
                  ...doc,
                  arquivo: payload.fileName,
                  status: 'Anexado' as const,
                  enviadoPor: actorName,
                  enviadoEm: timestamp,
                  aprovadoPor: null,
                  aprovadoEm: null,
                }
              : doc,
          );
          return { ...item, documentos: nextDocs };
        }

        const newDocId =
          payload.docTypeId === 'outro' ? `doc_custom_${Date.now()}` : payload.docTypeId;

        return {
          ...item,
          documentos: [
            ...item.documentos,
            {
              id: newDocId,
              nome: payload.docLabel,
              arquivo: payload.fileName,
              status: 'Anexado' as const,
              enviadoPor: actorName,
              enviadoEm: timestamp,
              aprovadoPor: null,
              aprovadoEm: null,
              custom: payload.docTypeId === 'outro',
            },
          ],
        };
      });

      setFeedback({
        variant: 'success',
        title: 'Documento anexado',
        message: `${payload.docLabel} (${payload.fileName}) anexado por ${actorName}.`,
      });
    },
    [actorName, updatePatient],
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
      updatePatient(payload.patientId, (item) => ({
        ...item,
        psicologo: payload.psicologo,
        diaFixo: payload.dia,
        horaFixa: payload.hora,
        diaHorario: nextSlotText,
      }));

      setFeedback({
        variant: 'success',
        title: 'Remanejamento concluído',
        message: `${target.nome} atualizado(a) para ${payload.psicologo} (${nextSlotText}) por ${actorName}.`,
      });

      return null;
    },
    [actorName, patients, psychologists, updatePatient],
  );

  const registerOutcome = useCallback(
    (payload: RegisterPatientOutcomePayload) => {
      const target = patients.find((item) => item.id === payload.patientId);
      if (!target) return;

      const timestamp = formatBrDateTime();
      const notes = payload.observacao?.trim() || undefined;

      if (payload.tipo === 'Excluir') {
        setPatients((prev) => prev.filter((item) => item.id !== payload.patientId));
        setFeedback({
          variant: 'info',
          title: 'Paciente excluído',
          message: `${target.nome} foi removido(a) da carteira por ${actorName}.`,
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
    },
    [actorName, patients, updatePatient],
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

      setFeedback({
        variant: 'success',
        title: 'Paciente reativado',
        message: `${target.nome} voltou ao status Ativo com ${target.psicologo} por ${actorName}.`,
      });
    },
    [actorName, patients, psychologists, updatePatient],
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
    removeCustomDocument,
    reassignPatient,
    registerOutcome,
    reactivatePatient,
  };
}
