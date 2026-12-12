import { ApiError } from '../../../shared/api/httpClient';
import { extrairViolacoesRfc7807 } from '../../../shared/api/problemaRfc7807';
import { validarIntervaloDisponibilidade } from '../../../shared/components/ui/EditorDisponibilidadeSemanal';
import { formatBrDateToIso } from '../../../shared/utils/date';
import {
  isValidCepLength,
  isValidCpfDigits,
  isValidEmail,
  isValidPhoneLength,
} from '../../../shared/utils/document';
import type {
  CampoErroInscricaoVoluntario,
  ErrosInscricaoVoluntario,
  EtapaInscricaoVoluntario,
  FeedbackColaboradores,
  FormularioInscricaoVoluntario,
  InscricaoVoluntarioRequisicaoDTO,
} from '../types/colaborador';

export const validarBlocoDisponibilidade = validarIntervaloDisponibilidade;

export function criarEstadoInicialInscricaoVoluntario(): FormularioInscricaoVoluntario {
  return {
    nomeCompleto: '',
    cpf: '',
    rg: '',
    dataNascimento: '',
    telefone: '',
    email: '',
    redeSocial: '',
    cep: '',
    rua: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    estado: 'SP',
    pais: 'Brasil',
    numCrp: '',
    modalidadeAtendimento: 'HIBRIDO',
    especialidade: '',
    publicoAlvoPreferencial: '',
    limiteSessoesSemana: '2',
    experienciaAnterior: '',
    propostaAtendimento: '',
    disponibilidades: [],
    consentimentoLgpd: false,
  };
}

/**
 * Converte data civil brasileira `DD/MM/AAAA` para `YYYY-MM-DD`, validando calendário real.
 */
export function converterDataBrParaIso(dataBr: string): string | null {
  return formatBrDateToIso(dataBr);
}

function calcularIdadeAnos(dataIso: string): number {
  const [anoStr, mesStr, diaStr] = dataIso.split('-');
  const ano = Number(anoStr);
  const mes = Number(mesStr);
  const dia = Number(diaStr);
  const hoje = new Date();
  let idade = hoje.getFullYear() - ano;
  const mesAtual = hoje.getMonth() + 1;
  const diaAtual = hoje.getDate();

  if (mesAtual < mes || (mesAtual === mes && diaAtual < dia)) {
    idade -= 1;
  }
  return idade;
}

export function validarEtapaIdentificacao(
  formulario: FormularioInscricaoVoluntario,
): ErrosInscricaoVoluntario {
  const erros: ErrosInscricaoVoluntario = {};

  if (formulario.nomeCompleto.trim().length < 3) {
    erros.nomeCompleto = 'Informe seu nome completo.';
  }

  if (!formulario.cpf.trim()) {
    erros.cpf = 'Informe seu CPF.';
  } else if (!isValidCpfDigits(formulario.cpf)) {
    erros.cpf = 'CPF inválido. Confira os 11 dígitos informados.';
  }

  const dataIso = converterDataBrParaIso(formulario.dataNascimento);
  if (!formulario.dataNascimento.trim()) {
    erros.dataNascimento = 'Informe sua data de nascimento.';
  } else if (!dataIso) {
    erros.dataNascimento = 'Informe uma data válida no formato DD/MM/AAAA.';
  } else if (calcularIdadeAnos(dataIso) < 18) {
    erros.dataNascimento = 'O voluntariado clínico exige idade mínima de 18 anos completos.';
  }

  if (!formulario.telefone.trim()) {
    erros.telefone = 'Informe um telefone ou WhatsApp para contato.';
  } else if (!isValidPhoneLength(formulario.telefone)) {
    erros.telefone = 'Informe um telefone válido com DDD (10 ou 11 dígitos).';
  }

  if (!formulario.email.trim()) {
    erros.email = 'Informe seu e-mail para contato e acesso futuro.';
  } else if (!isValidEmail(formulario.email)) {
    erros.email = 'Informe um endereço de e-mail válido (ex.: nome@dominio.com.br).';
  }

  return erros;
}

export function validarEtapaEndereco(
  formulario: FormularioInscricaoVoluntario,
): ErrosInscricaoVoluntario {
  const erros: ErrosInscricaoVoluntario = {};

  if (!formulario.cep.trim()) {
    erros.cep = 'Informe o CEP.';
  } else if (!isValidCepLength(formulario.cep)) {
    erros.cep = 'Informe um CEP válido com 8 dígitos (ex.: 14801-000).';
  }

  if (!formulario.rua.trim()) {
    erros.rua = 'Informe a rua ou logradouro.';
  }

  if (!formulario.numero.trim()) {
    erros.numero = 'Informe o número do endereço (ou S/N).';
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

export function validarEtapaPerfilProfissional(
  formulario: FormularioInscricaoVoluntario,
): ErrosInscricaoVoluntario {
  const erros: ErrosInscricaoVoluntario = {};

  if (formulario.numCrp.trim().length < 4) {
    erros.numCrp = 'Informe seu registro CRP (ex.: CRP 06/123456).';
  }

  if (!formulario.especialidade.trim()) {
    erros.especialidade = 'Informe sua especialidade ou área de atuação.';
  }

  if (!formulario.publicoAlvoPreferencial.trim()) {
    erros.publicoAlvoPreferencial = 'Informe o público-alvo preferencial de atendimento.';
  }

  const limite = Number(formulario.limiteSessoesSemana);
  if (!Number.isInteger(limite) || limite < 1 || limite > 30) {
    erros.limiteSessoesSemana = 'Informe uma quantidade semanal entre 1 e 30 sessões.';
  }

  return erros;
}

export function validarEtapaDisponibilidadeLgpd(
  formulario: FormularioInscricaoVoluntario,
): ErrosInscricaoVoluntario {
  const erros: ErrosInscricaoVoluntario = {};

  if (formulario.disponibilidades.length === 0) {
    erros.disponibilidades =
      'Adicione ao menos uma faixa de horário disponível na sua grade semanal.';
  } else {
    const existeHorarioInvalido = formulario.disponibilidades.some(
      (bloco) => bloco.horaFim <= bloco.horaInicio,
    );
    if (existeHorarioInvalido) {
      erros.disponibilidades =
        'Existem horários com término anterior ou igual ao início. Revise sua grade.';
    }
  }

  if (!formulario.consentimentoLgpd) {
    erros.consentimentoLgpd =
      'É obrigatório declarar ciência e concordância com o tratamento de dados conforme a LGPD.';
  }

  return erros;
}

export function possuiErrosInscricao(erros: ErrosInscricaoVoluntario): boolean {
  return Object.values(erros).some((mensagem) => Boolean(mensagem));
}

export function montarPayloadInscricaoVoluntario(
  formulario: FormularioInscricaoVoluntario,
): InscricaoVoluntarioRequisicaoDTO {
  const dataIso = converterDataBrParaIso(formulario.dataNascimento) ?? formulario.dataNascimento;

  return {
    nomeCompleto: formulario.nomeCompleto.trim(),
    cpf: formulario.cpf.trim(),
    rg: formulario.rg.trim() || undefined,
    dataNascimento: dataIso,
    telefone: formulario.telefone.trim(),
    email: formulario.email.trim(),
    redeSocial: formulario.redeSocial.trim() || undefined,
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
    numCrp: formulario.numCrp.trim(),
    modalidadeAtendimento: formulario.modalidadeAtendimento,
    especialidade: formulario.especialidade.trim(),
    publicoAlvoPreferencial: formulario.publicoAlvoPreferencial.trim(),
    limiteSessoesSemana: Math.max(1, Number(formulario.limiteSessoesSemana) || 1),
    experienciaAnterior: formulario.experienciaAnterior.trim() || undefined,
    propostaAtendimento: formulario.propostaAtendimento.trim() || undefined,
    disponibilidades: formulario.disponibilidades.map((bloco) => ({
      diaSemana: bloco.diaSemana,
      horaInicio: bloco.horaInicio,
      horaFim: bloco.horaFim,
      modalidade: bloco.modalidade,
    })),
    consentimentoLgpd: formulario.consentimentoLgpd,
  };
}

const MAPA_CAMPO_ETAPA: Record<CampoErroInscricaoVoluntario, EtapaInscricaoVoluntario> = {
  nomeCompleto: 1,
  cpf: 1,
  dataNascimento: 1,
  telefone: 1,
  email: 1,
  cep: 2,
  rua: 2,
  numero: 2,
  bairro: 2,
  cidade: 2,
  estado: 2,
  pais: 2,
  numCrp: 3,
  modalidadeAtendimento: 3,
  especialidade: 3,
  publicoAlvoPreferencial: 3,
  limiteSessoesSemana: 3,
  disponibilidades: 4,
  consentimentoLgpd: 4,
};

function normalizarCampoServidor(campoBruto: string): CampoErroInscricaoVoluntario | null {
  const limpo = campoBruto
    .trim()
    .replace(/^endereco\./i, '')
    .replace(/\[\d+\]\..*$/, '')
    .toLowerCase();

  const mapa: Record<string, CampoErroInscricaoVoluntario> = {
    nomecompleto: 'nomeCompleto',
    nome_completo: 'nomeCompleto',
    cpf: 'cpf',
    datanascimento: 'dataNascimento',
    data_nascimento: 'dataNascimento',
    telefone: 'telefone',
    email: 'email',
    cep: 'cep',
    rua: 'rua',
    logradouro: 'rua',
    numero: 'numero',
    bairro: 'bairro',
    cidade: 'cidade',
    estado: 'estado',
    pais: 'pais',
    numcrp: 'numCrp',
    num_crp: 'numCrp',
    crp: 'numCrp',
    modalidadeatendimento: 'modalidadeAtendimento',
    modalidade_atendimento: 'modalidadeAtendimento',
    especialidade: 'especialidade',
    publicoalvopreferencial: 'publicoAlvoPreferencial',
    publico_alvo_preferencial: 'publicoAlvoPreferencial',
    limitesessoessemana: 'limiteSessoesSemana',
    limite_sessoes_semana: 'limiteSessoesSemana',
    disponibilidades: 'disponibilidades',
    consentimentolgpd: 'consentimentoLgpd',
    consentimento_lgpd: 'consentimentoLgpd',
  };

  return mapa[limpo] ?? null;
}

function obterPrimeiraEtapaComErro(
  erros: ErrosInscricaoVoluntario,
): EtapaInscricaoVoluntario | null {
  let menorEtapa: EtapaInscricaoVoluntario | null = null;
  for (const [chave, mensagem] of Object.entries(erros)) {
    if (!mensagem) continue;
    const etapa = MAPA_CAMPO_ETAPA[chave as CampoErroInscricaoVoluntario];
    if (etapa && (menorEtapa === null || etapa < menorEtapa)) {
      menorEtapa = etapa;
    }
  }
  return menorEtapa;
}

export function mapearErroInscricaoRfc7807(erro: unknown): {
  alerta: FeedbackColaboradores;
  errosCampo: ErrosInscricaoVoluntario;
  etapaDestino: EtapaInscricaoVoluntario | null;
} {
  if (!(erro instanceof ApiError)) {
    return {
      alerta: {
        variante: 'danger',
        titulo: 'Não foi possível enviar sua inscrição',
        mensagem:
          'Ocorreu uma falha inesperada durante o envio. Seus dados foram preservados; tente novamente em instantes.',
      },
      errosCampo: {},
      etapaDestino: null,
    };
  }

  const errosCampo = extrairViolacoesRfc7807(erro.details, normalizarCampoServidor);
  const etapaDestino = obterPrimeiraEtapaComErro(errosCampo);

  if (erro.status === 409 || erro.code === 'CONFLICT') {
    return {
      alerta: {
        variante: 'warning',
        titulo: 'Cadastro já existente',
        mensagem:
          erro.message ||
          'Já existe uma inscrição registrada com este CPF ou e-mail. Confira os dados informados ou contate a Coordenação do CACS.',
      },
      errosCampo,
      etapaDestino: etapaDestino ?? 1,
    };
  }

  if (erro.status === 400 || erro.status === 422 || erro.code === 'VALIDATION_ERROR') {
    return {
      alerta: {
        variante: 'danger',
        titulo: 'Revise os dados informados',
        mensagem:
          erro.message ||
          'Alguns campos precisam de ajuste antes da conclusão da inscrição. Todos os dados digitados foram preservados.',
      },
      errosCampo,
      etapaDestino,
    };
  }

  if (erro.status === 429 || erro.code === 'RATE_LIMITED') {
    return {
      alerta: {
        variante: 'warning',
        titulo: 'Muitas tentativas em sequência',
        mensagem:
          erro.message ||
          'Aguarde alguns instantes antes de tentar enviar novamente. Seus dados continuam preenchidos.',
      },
      errosCampo: {},
      etapaDestino: null,
    };
  }

  if (erro.code === 'TIMEOUT' || erro.code === 'NETWORK_ERROR') {
    return {
      alerta: {
        variante: 'warning',
        titulo: 'Sem conexão com o servidor',
        mensagem: `${erro.message} Seus dados permanecem preenchidos para nova tentativa.`,
      },
      errosCampo: {},
      etapaDestino: null,
    };
  }

  return {
    alerta: {
      variante: 'danger',
      titulo: 'Não foi possível concluir a inscrição',
      mensagem:
        erro.message ||
        'Ocorreu uma indisponibilidade temporária. Seus dados foram preservados; tente novamente em instantes.',
    },
    errosCampo,
    etapaDestino,
  };
}
