import { ApiError } from '../../../shared/api/httpClient';
import { extrairViolacoesRfc7807 } from '../../../shared/api/problemaRfc7807';
import {
  calculateAgeFromBirthDate,
  formatBrDateToIso,
} from '../../../shared/utils/date';
import {
  isValidCepLength,
  isValidCpfDigits,
  isValidEmail,
  isValidPhoneLength,
} from '../../../shared/utils/document';
import type {
  AlertaInscricaoPaciente,
  CampoErroInscricaoPaciente,
  ErrosInscricaoPaciente,
  EtapaInscricaoPaciente,
  FormularioInscricaoPaciente,
  InscricaoPacienteRequisicaoDTO,
} from '../types/inscricaoPaciente';
import { formatarContatoEmergencia } from './contatoEmergencia';

export const IDADE_LIMITE_RESPONSAVEL_LEGAL = 15;

export function criarEstadoInicialInscricaoPaciente(): FormularioInscricaoPaciente {
  return {
    nomeCompleto: '',
    cpf: '',
    rg: '',
    dataNascimento: '',
    sexo: '',
    estadoCivil: '',
    profissao: '',
    escolaridade: '',
    telefone: '',
    email: '',
    nomeParentescoContatoEmergencia: '',
    telefoneContatoEmergencia: '',
    limitacao: '',
    participaProgramaSocial: false,
    qualProgramaSocial: '',
    nomeResponsavelLegal: '',
    cpfResponsavelLegal: '',
    contatoResponsavelLegal: '',
    documentoResponsavelLegal: null,
    cep: '',
    rua: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    estado: 'SP',
    pais: 'Brasil',
    motivoTerapia: '',
    maioresQueixas: '',
    fezAcompanhamentoAnterior: false,
    diagnosticoSaudeMental: '',
    trabalhandoAtualmente: false,
    observacoesPaciente: '',
    preferenciaModalidade: 'INDIFERENTE',
    disponibilidadeOnline: false,
    disponibilidades: [],
    autorizacaoLgpd: false,
  };
}

export function calcularIdadePaciente(dataNascimentoBr: string): number | null {
  return calculateAgeFromBirthDate(dataNascimentoBr);
}

export function exigeResponsavelLegal(idade: number | null): boolean {
  return idade !== null && idade <= IDADE_LIMITE_RESPONSAVEL_LEGAL;
}

export function validarEtapaDadosPessoaisPaciente(
  formulario: FormularioInscricaoPaciente,
): ErrosInscricaoPaciente {
  const erros: ErrosInscricaoPaciente = {};
  const idade = calcularIdadePaciente(formulario.dataNascimento);

  if (formulario.nomeCompleto.trim().length < 3) {
    erros.nomeCompleto = 'Por favor, informe seu nome completo.';
  }

  if (!formulario.cpf.trim()) {
    erros.cpf = 'Por favor, informe o CPF.';
  } else if (!isValidCpfDigits(formulario.cpf)) {
    erros.cpf = 'CPF inválido. Confira os 11 dígitos informados.';
  }

  if (!formulario.dataNascimento.trim()) {
    erros.dataNascimento = 'Por favor, informe a data de nascimento.';
  } else if (idade === null) {
    erros.dataNascimento = 'Informe uma data válida no formato DD/MM/AAAA.';
  }

  if (!formulario.sexo.trim()) {
    erros.sexo = 'Por favor, selecione uma opção para o campo sexo.';
  }

  if (!formulario.telefone.trim()) {
    erros.telefone = 'Informe um telefone ou WhatsApp para contato.';
  } else if (!isValidPhoneLength(formulario.telefone)) {
    erros.telefone = 'Informe um telefone válido com DDD (10 ou 11 dígitos).';
  }

  if (!formulario.email.trim()) {
    erros.email = 'Por favor, informe um e-mail para notificações de agendamento e documentos.';
  } else if (!isValidEmail(formulario.email)) {
    erros.email = 'Informe um endereço de e-mail válido (ex.: nome@dominio.com.br).';
  }

  if (formulario.nomeParentescoContatoEmergencia.trim().length < 3) {
    erros.nomeParentescoContatoEmergencia =
      'Informe o nome completo e o grau de parentesco do contato de emergência (ex.: Maria Silva — Mãe).';
  }

  if (!formulario.telefoneContatoEmergencia.trim()) {
    erros.telefoneContatoEmergencia = 'Informe o telefone ou WhatsApp do contato de emergência.';
  } else if (!isValidPhoneLength(formulario.telefoneContatoEmergencia)) {
    erros.telefoneContatoEmergencia =
      'Informe um telefone válido com DDD (10 ou 11 dígitos) para o contato de emergência.';
  }

  if (formulario.participaProgramaSocial && !formulario.qualProgramaSocial.trim()) {
    erros.qualProgramaSocial = 'Informe de qual programa social você participa.';
  }

  // Regra crítica de menoridade (<= 15 anos — RF-04 / RN-06 / RN-13)
  if (exigeResponsavelLegal(idade)) {
    if (formulario.nomeResponsavelLegal.trim().length < 3) {
      erros.nomeResponsavelLegal = 'Informe o nome completo do responsável legal.';
    }

    if (!formulario.cpfResponsavelLegal.trim()) {
      erros.cpfResponsavelLegal = 'Informe o CPF do responsável legal.';
    } else if (!isValidCpfDigits(formulario.cpfResponsavelLegal)) {
      erros.cpfResponsavelLegal = 'CPF do responsável legal inválido. Confira os 11 dígitos.';
    }

    if (!formulario.contatoResponsavelLegal.trim()) {
      erros.contatoResponsavelLegal = 'Informe o telefone ou WhatsApp do responsável legal.';
    } else if (!isValidPhoneLength(formulario.contatoResponsavelLegal)) {
      erros.contatoResponsavelLegal =
        'Informe um telefone válido com DDD para o responsável legal.';
    }

    if (!formulario.documentoResponsavelLegal) {
      erros.documentoResponsavelLegal =
        'Anexe em PDF o documento de identificação do responsável legal (RG, CNH ou termo de guarda — máx. 10 MB).';
    }
  }

  return erros;
}

export function validarEtapaEnderecoPaciente(
  formulario: FormularioInscricaoPaciente,
): ErrosInscricaoPaciente {
  const erros: ErrosInscricaoPaciente = {};

  if (!formulario.cep.trim()) {
    erros.cep = 'Informe o CEP.';
  } else if (!isValidCepLength(formulario.cep)) {
    erros.cep = 'Informe um CEP válido com 8 dígitos (ex.: 14801-000).';
  }

  if (!formulario.rua.trim()) {
    erros.rua = 'Informe a rua ou logradouro.';
  }

  if (!formulario.numero.trim()) {
    erros.numero = 'Informe o número da residência (ou S/N).';
  }

  if (!formulario.bairro.trim()) {
    erros.bairro = 'Informe o bairro.';
  }

  if (!formulario.cidade.trim()) {
    erros.cidade = 'Informe a cidade.';
  }

  if (!formulario.estado.trim()) {
    erros.estado = 'Selecione o estado (UF).';
  }

  if (!formulario.pais.trim()) {
    erros.pais = 'Informe o país.';
  }

  return erros;
}

export function validarEtapaAcolhimentoPaciente(
  formulario: FormularioInscricaoPaciente,
): ErrosInscricaoPaciente {
  const erros: ErrosInscricaoPaciente = {};

  if (formulario.motivoTerapia.trim().length < 5) {
    erros.motivoTerapia =
      'Conte brevemente qual é o principal motivo que o(a) faz procurar atendimento hoje.';
  }

  if (formulario.maioresQueixas.trim().length < 5) {
    erros.maioresQueixas = 'Compartilhe resumidamente suas principais dificuldades neste momento.';
  }

  return erros;
}

export function validarEtapaDisponibilidadeLgpdPaciente(
  formulario: FormularioInscricaoPaciente,
): ErrosInscricaoPaciente {
  const erros: ErrosInscricaoPaciente = {};
  const idade = calcularIdadePaciente(formulario.dataNascimento);
  const ehMenor = exigeResponsavelLegal(idade);

  if (ehMenor && formulario.preferenciaModalidade === 'ONLINE') {
    erros.preferenciaModalidade =
      'Para crianças e adolescentes de até 15 anos, os atendimentos ocorrem exclusivamente na modalidade presencial no CACS.';
  }

  if (formulario.disponibilidades.length === 0) {
    erros.disponibilidades =
      'Adicione pelo menos um dia e horário em que você tem disponibilidade para o atendimento.';
  } else if (
    ehMenor &&
    formulario.disponibilidades.some((bloco) => bloco.modalidade === 'ONLINE')
  ) {
    erros.disponibilidades =
      'Para crianças e adolescentes de até 15 anos, selecione apenas horários na modalidade presencial.';
  }

  if (!formulario.autorizacaoLgpd) {
    erros.autorizacaoLgpd =
      'Para enviar sua inscrição, é necessário concordar com o termo de autorização e proteção de dados.';
  }

  return erros;
}

export function possuiErrosInscricaoPaciente(erros: ErrosInscricaoPaciente): boolean {
  return Object.values(erros).some((mensagem) => Boolean(mensagem));
}

export function montarPayloadInscricaoPaciente(
  formulario: FormularioInscricaoPaciente,
): InscricaoPacienteRequisicaoDTO {
  const idade = calcularIdadePaciente(formulario.dataNascimento);
  const ehMenor = exigeResponsavelLegal(idade);
  const dataIso = formatBrDateToIso(formulario.dataNascimento) ?? formulario.dataNascimento;

  const preferenciaSegura = ehMenor ? 'PRESENCIAL' : formulario.preferenciaModalidade;
  const disponibilidadeOnlineSegura = ehMenor ? false : formulario.disponibilidadeOnline;

  return {
    nomeCompleto: formulario.nomeCompleto.trim(),
    cpf: formulario.cpf.trim(),
    rg: formulario.rg.trim() || undefined,
    dataNascimento: dataIso,
    sexo: formulario.sexo.trim(),
    estadoCivil: formulario.estadoCivil || undefined,
    profissao: formulario.profissao.trim() || undefined,
    escolaridade: formulario.escolaridade || undefined,
    telefone: formulario.telefone.trim(),
    email: formulario.email.trim(),
    contatoEmergencia: formatarContatoEmergencia(
      formulario.nomeParentescoContatoEmergencia,
      formulario.telefoneContatoEmergencia,
    ),
    limitacao: formulario.limitacao.trim() || undefined,
    participaProgramaSocial: formulario.participaProgramaSocial,
    qualProgramaSocial: formulario.participaProgramaSocial
      ? formulario.qualProgramaSocial.trim()
      : undefined,
    ...(ehMenor
      ? {
          nomeResponsavelLegal: formulario.nomeResponsavelLegal.trim(),
          cpfResponsavelLegal: formulario.cpfResponsavelLegal.trim(),
          contatoResponsavelLegal: formulario.contatoResponsavelLegal.trim(),
        }
      : {}),
    endereco: {
      cep: formulario.cep.trim(),
      rua: formulario.rua.trim(),
      numero: formulario.numero.trim(),
      complemento: formulario.complemento.trim() || undefined,
      bairro: formulario.bairro.trim(),
      cidade: formulario.cidade.trim(),
      estado: formulario.estado.trim(),
      pais: formulario.pais.trim(),
    },
    triagem: {
      motivoTerapia: formulario.motivoTerapia.trim(),
      maioresQueixas: formulario.maioresQueixas.trim(),
      fezAcompanhamentoAnterior: formulario.fezAcompanhamentoAnterior,
      diagnosticoSaudeMental: formulario.diagnosticoSaudeMental.trim() || undefined,
      trabalhandoAtualmente: formulario.trabalhandoAtualmente,
      preferenciaModalidade: preferenciaSegura,
      disponibilidadeOnline: disponibilidadeOnlineSegura,
      observacoesPaciente: formulario.observacoesPaciente.trim() || undefined,
    },
    disponibilidades: formulario.disponibilidades.map((bloco) => ({
      diaSemana: bloco.diaSemana,
      horaInicio: bloco.horaInicio,
      horaFim: bloco.horaFim,
      modalidade: ehMenor ? 'PRESENCIAL' : bloco.modalidade,
    })),
    autorizacaoLgpd: formulario.autorizacaoLgpd,
  };
}

const MAPA_CAMPO_ETAPA_PACIENTE: Record<CampoErroInscricaoPaciente, EtapaInscricaoPaciente> = {
  nomeCompleto: 1,
  cpf: 1,
  dataNascimento: 1,
  sexo: 1,
  telefone: 1,
  email: 1,
  nomeParentescoContatoEmergencia: 1,
  telefoneContatoEmergencia: 1,
  qualProgramaSocial: 1,
  nomeResponsavelLegal: 1,
  cpfResponsavelLegal: 1,
  contatoResponsavelLegal: 1,
  documentoResponsavelLegal: 1,
  cep: 2,
  rua: 2,
  numero: 2,
  bairro: 2,
  cidade: 2,
  estado: 2,
  pais: 2,
  motivoTerapia: 3,
  maioresQueixas: 3,
  preferenciaModalidade: 4,
  disponibilidades: 4,
  autorizacaoLgpd: 4,
};

function normalizarCampoServidorPaciente(campoBruto: string): CampoErroInscricaoPaciente | null {
  const limpo = campoBruto
    .trim()
    .replace(/^(endereco|triagem)\./i, '')
    .replace(/\[\d+\]\..*$/, '')
    .toLowerCase();

  const mapa: Record<string, CampoErroInscricaoPaciente> = {
    nomecompleto: 'nomeCompleto',
    nome_completo: 'nomeCompleto',
    cpf: 'cpf',
    datanascimento: 'dataNascimento',
    data_nascimento: 'dataNascimento',
    sexo: 'sexo',
    telefone: 'telefone',
    email: 'email',
    contatoemergencia: 'nomeParentescoContatoEmergencia',
    contato_emergencia: 'nomeParentescoContatoEmergencia',
    nomeparentescocontatoemergencia: 'nomeParentescoContatoEmergencia',
    nome_parentesco_contato_emergencia: 'nomeParentescoContatoEmergencia',
    telefonecontatoemergencia: 'telefoneContatoEmergencia',
    telefone_contato_emergencia: 'telefoneContatoEmergencia',
    qualprogramasocial: 'qualProgramaSocial',
    qual_programa_social: 'qualProgramaSocial',
    nomeresponsavellegal: 'nomeResponsavelLegal',
    nome_responsavel_legal: 'nomeResponsavelLegal',
    cpfresponsavellegal: 'cpfResponsavelLegal',
    cpf_responsavel_legal: 'cpfResponsavelLegal',
    contatoresponsavellegal: 'contatoResponsavelLegal',
    contato_responsavel_legal: 'contatoResponsavelLegal',
    documentoresponsavellegal: 'documentoResponsavelLegal',
    documento_responsavel_legal: 'documentoResponsavelLegal',
    documentoresponsavel: 'documentoResponsavelLegal',
    arquivo: 'documentoResponsavelLegal',
    cep: 'cep',
    rua: 'rua',
    logradouro: 'rua',
    numero: 'numero',
    bairro: 'bairro',
    cidade: 'cidade',
    estado: 'estado',
    pais: 'pais',
    motivoterapia: 'motivoTerapia',
    motivo_terapia: 'motivoTerapia',
    maioresqueixas: 'maioresQueixas',
    maiores_queixas: 'maioresQueixas',
    preferenciamodalidade: 'preferenciaModalidade',
    preferencia_modalidade: 'preferenciaModalidade',
    disponibilidades: 'disponibilidades',
    autorizacaolgpd: 'autorizacaoLgpd',
    autorizacao_lgpd: 'autorizacaoLgpd',
  };

  return mapa[limpo] ?? null;
}

export function mapearErroInscricaoPacienteRfc7807(erro: unknown): {
  alerta: AlertaInscricaoPaciente;
  errosCampo: ErrosInscricaoPaciente;
  etapaDestino: EtapaInscricaoPaciente | null;
} {
  if (!(erro instanceof ApiError)) {
    return {
      alerta: {
        variante: 'danger',
        titulo: 'Não foi possível concluir o envio agora',
        mensagem:
          'Ocorreu uma falha inesperada durante o envio. Todas as suas respostas foram mantidas; tente novamente em instantes.',
      },
      errosCampo: {},
      etapaDestino: null,
    };
  }

  const errosCampo = extrairViolacoesRfc7807(erro.details, normalizarCampoServidorPaciente);

  let etapaDestino: EtapaInscricaoPaciente | null = null;
  for (const [chave, mensagem] of Object.entries(errosCampo)) {
    if (!mensagem) continue;
    const etapa = MAPA_CAMPO_ETAPA_PACIENTE[chave as CampoErroInscricaoPaciente];
    if (etapa && (etapaDestino === null || etapa < etapaDestino)) {
      etapaDestino = etapa;
    }
  }

  if (erro.status === 413) {
    return {
      alerta: {
        variante: 'danger',
        titulo: 'Arquivo PDF acima do limite',
        mensagem:
          erro.message ||
          'O documento PDF enviado ultrapassa o limite máximo de 10 MB. Compacte o arquivo e tente novamente.',
      },
      errosCampo: {
        ...errosCampo,
        documentoResponsavelLegal: 'O arquivo PDF ultrapassa o limite máximo permitido de 10 MB.',
      },
      etapaDestino: 1,
    };
  }

  if (erro.status === 409 || erro.code === 'CONFLICT') {
    return {
      alerta: {
        variante: 'warning',
        titulo: 'Inscrição já registrada',
        mensagem:
          erro.message ||
          'Já existe uma solicitação de acolhimento registrada com este CPF. Caso precise atualizar seus dados, entre em contato com a recepção do CACS.',
      },
      errosCampo,
      etapaDestino: etapaDestino ?? 1,
    };
  }

  if (erro.status === 400 || erro.status === 422 || erro.code === 'VALIDATION_ERROR') {
    return {
      alerta: {
        variante: 'danger',
        titulo: 'Revise algumas informações',
        mensagem:
          erro.message ||
          'Alguns campos precisam de ajuste antes de concluir sua inscrição. Todas as suas respostas foram preservadas.',
      },
      errosCampo,
      etapaDestino,
    };
  }

  if (erro.status === 429 || erro.code === 'RATE_LIMITED') {
    return {
      alerta: {
        variante: 'warning',
        titulo: 'Muitas tentativas em pouco tempo',
        mensagem:
          erro.message ||
          'Aguarde um instante antes de tentar enviar novamente. Suas respostas continuam preenchidas.',
      },
      errosCampo: {},
      etapaDestino: null,
    };
  }

  if (erro.code === 'TIMEOUT' || erro.code === 'NETWORK_ERROR') {
    return {
      alerta: {
        variante: 'warning',
        titulo: 'Sem conexão no momento',
        mensagem: `${erro.message} Não se preocupe: todas as suas respostas continuam preenchidas na tela.`,
      },
      errosCampo: {},
      etapaDestino: null,
    };
  }

  return {
    alerta: {
      variante: 'danger',
      titulo: 'Não foi possível enviar sua inscrição',
      mensagem:
        erro.message ||
        'Ocorreu uma indisponibilidade temporária. Suas respostas foram preservadas; tente novamente em instantes.',
    },
    errosCampo,
    etapaDestino,
  };
}
