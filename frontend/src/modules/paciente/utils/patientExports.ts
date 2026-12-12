import type {
  PdfDocumentSection,
  PdfDocumentSpec,
  PdfKeyValueItem,
} from '../../../shared/utils/pdfExport';
import { groupAvailabilityByWeekday } from '../../../shared/utils/schedule';
import type { ActivePatient, PatientRegistrationData } from '../types/paciente';
import { extrairContatoEmergencia, formatarContatoEmergencia } from './contatoEmergencia';

export interface PatientSheetExportOptions {
  includeClinical: boolean;
  extraHeaderSummary?: readonly PdfKeyValueItem[];
}

/**
 * Monta a especificação estruturada de PDF da ficha cadastral do paciente,
 * respeitando rigorosamente o sigilo clínico (CFP / LGPD).
 */
export function buildPatientRegistrationPdfSpec(
  patient: PatientRegistrationData,
  options: PatientSheetExportOptions,
): PdfDocumentSpec {
  const groupedAvailability = groupAvailabilityByWeekday(patient.disponibilidades);
  const availabilityValue =
    groupedAvailability.length > 0
      ? groupedAvailability.map((g) => `${g.diaLabel} às ${g.horarios.join(', ')}`).join(' | ')
      : 'Não informada';

  const sections: PdfDocumentSection[] = [
    {
      title: '1. Identificação e Contato',
      fields: [
        { label: 'Nome completo', value: patient.nome },
        { label: 'CPF', value: patient.cpf || 'Não informado' },
        { label: 'RG', value: patient.rg || 'Não informado' },
        {
          label: 'Data de nascimento (idade)',
          value: `${patient.dataNascimento || 'Não informada'} (${patient.idade} anos)`,
        },
        { label: 'Sexo', value: patient.sexo || 'Não informado' },
        { label: 'Estado civil', value: patient.estadoCivil || 'Não informado' },
        { label: 'Escolaridade', value: patient.escolaridade || 'Não informada' },
        { label: 'Profissão', value: patient.profissao || 'Não informada' },
        {
          label: 'Trabalhando no momento',
          value: patient.trabalhandoAtualmente || 'Não informado',
        },
        { label: 'Telefone / WhatsApp', value: patient.telefone || 'Não informado' },
        { label: 'E-mail', value: patient.email || 'Não informado' },
        { label: 'Endereço', value: patient.endereco || 'Não informado' },
        {
          label: 'Responsável legal',
          value: patient.responsavelLegal?.nome
            ? `${patient.responsavelLegal.nome} (${patient.responsavelLegal.vinculo || 'Responsável'}) — ${patient.responsavelLegal.telefone || 'Sem telefone'}`
            : 'Não possui',
        },
        {
          label: 'Contato de emergência',
          value: (() => {
            const { nomeParentesco, telefone } = extrairContatoEmergencia(
              patient.contatoEmergencia,
            );
            return nomeParentesco || telefone
              ? formatarContatoEmergencia(nomeParentesco, telefone)
              : 'Não informado';
          })(),
        },
      ],
    },
    {
      title: '2. Situação Socioeconômica e Acessibilidade',
      fields: [
        { label: 'Origem', value: patient.origem || 'Não informada' },
        { label: 'Limitação / acessibilidade', value: patient.limitacao || 'Nenhuma' },
        { label: 'Participa de programa social?', value: patient.participaProgramaSocial },
        {
          label: 'Qual programa social',
          value:
            patient.participaProgramaSocial === 'Sim'
              ? patient.qualProgramaSocial || 'Não especificado'
              : 'Não se aplica',
        },
      ],
    },
    {
      title: '3. Preferências de Atendimento e Autorização',
      fields: [
        { label: 'Disponibilidade de dias e horários', value: availabilityValue },
        {
          label: 'Preferência de atendimento',
          value: patient.preferenciaAtendimento || 'Individual',
        },
        { label: 'Modalidade recomendada', value: patient.modalidade },
        {
          label: 'Acesso à internet / atendimento online',
          value: patient.acessoInternetOnline || patient.modalidade,
        },
        {
          label: 'Autorização na inscrição',
          value:
            patient.autorizacaoInscricao ||
            'Autorizado na inscrição (ciência de triagem e contato institucional)',
        },
      ],
    },
  ];

  if (options.includeClinical) {
    sections.push({
      title: '4. Informações Clínicas da Inscrição (Sigilo CFP / LGPD)',
      fields: [
        {
          label: 'Principal motivo para procurar terapia',
          value: patient.motivoTerapia || 'Não informado',
        },
        { label: 'Maiores queixas', value: patient.maioresQueixas || 'Não informadas' },
        {
          label: 'Acompanhamento psicológico anterior',
          value: patient.acompanhamentoAnterior || 'Não informado',
        },
        {
          label: 'Diagnóstico de saúde mental',
          value: patient.diagnosticoSaudeMental || 'Não informado',
        },
        {
          label: 'Observações compartilhadas pelo paciente',
          value: patient.observacoesPaciente || 'Nenhuma observação adicional informada.',
        },
      ],
    });
  }

  return {
    documentTitle: options.includeClinical
      ? 'Ficha do Paciente'
      : 'Ficha Cadastral do Paciente',
    subtitle: `${patient.prontuario} — ${patient.nome}`,
    headerSummary: [
      { label: 'Prontuário', value: patient.prontuario },
      { label: 'Paciente', value: patient.nome },
      {
        label: 'Data/Hora de inscrição',
        value: patient.carimboDataHora || patient.dataInscricao,
      },
      { label: 'Origem', value: patient.origem },
      ...(options.extraHeaderSummary ?? []),
    ],
    sections,
    confidentialNotice: options.includeClinical
      ? 'Documento sigiloso — Protegido pela Resolução CFP nº 001/2009 e LGPD.'
      : 'Documento cadastral administrativo — Sem conteúdo clínico (CFP / LGPD).',
  };
}

/**
 * Monta a especificação estruturada de PDF do Breve Relato das Sessões
 * (restrito exclusivamente a perfis com acesso clínico autorizado).
 */
export function buildPatientBriefReportPdfSpec(patient: ActivePatient): PdfDocumentSpec {
  const orderedSessions = [...patient.historicoSessoes].sort((a, b) => a.numero - b.numero);

  const sections: PdfDocumentSection[] = [
    {
      title: 'Anamnese Inicial',
      paragraphs: [patient.anamnese || 'Nenhuma anamnese registrada até o momento.'],
    },
    orderedSessions.length === 0
      ? {
          title: 'Evolução por Sessão',
          paragraphs: ['Nenhuma sessão registrada até o momento.'],
        }
      : {
          title: 'Evolução por Sessão',
          sessions: orderedSessions.map((session) => ({
            heading: `Sessão ${session.numero}  •  ${session.data}`,
            meta: `Presença: ${session.presenca}  •  Profissional: ${session.autor}`,
            body: session.relato,
            extraLabel: session.anamnese ? 'Anamnese (Sessão 1)' : undefined,
            extraBody: session.anamnese,
          })),
        },
  ];

  return {
    documentTitle: 'Breve Relato das Sessões',
    subtitle: `${patient.prontuario} — ${patient.nome}`,
    headerSummary: [
      { label: 'Prontuário', value: patient.prontuario },
      { label: 'Paciente', value: patient.nome },
      { label: 'Status do acompanhamento', value: patient.status },
      { label: 'Psicólogo(a) responsável', value: patient.psicologo },
      { label: 'Ciclo', value: `${patient.sessoesConcluidas}/${patient.totalSessoes} sessões` },
    ],
    sections,
    confidentialNotice:
      'Documento clínico sigiloso — Resolução CFP nº 001/2009 e LGPD. Uso exclusivo da equipe clínica.',
  };
}
