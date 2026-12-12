import { ApiError } from '../../../shared/api/httpClient';
import {
  extrairDetalheLegivelRfc7807,
  extrairProblemaRfc7807,
  extrairViolacoesRfc7807,
} from '../../../shared/api/problemaRfc7807';
import { isValidEmail } from '../../../shared/utils/document';
import type {
  AlertaAutenticacao,
  AvaliacaoForcaSenha,
  ErroRedefinicaoMapeado,
  ErrosFormularioRecuperacao,
  ErrosFormularioRedefinicao,
  RequisitoSenhaAvaliado,
} from '../types/autenticacao';

const COMPRIMENTO_MINIMO_SENHA = 8;

const PALAVRAS_CHAVE_TOKEN_INVALIDO = [
  'token',
  'expirad',
  'utilizad',
  'usado',
  'usada',
  'revogad',
  'link',
  'invalido',
  'inválid',
];

export function validarEmailRecuperacao(email: string): ErrosFormularioRecuperacao {
  const emailNormalizado = email.trim();

  if (!emailNormalizado) {
    return { email: 'Informe seu e-mail institucional ou cadastrado.' };
  }

  if (!isValidEmail(emailNormalizado)) {
    return { email: 'Informe um endereço de e-mail válido (ex.: nome@cacs.org.br).' };
  }

  return {};
}

export function avaliarRequisitosSenha(senha: string): AvaliacaoForcaSenha {
  const requisitos: readonly RequisitoSenhaAvaliado[] = [
    {
      id: 'comprimentoMinimo',
      rotulo: `Pelo menos ${COMPRIMENTO_MINIMO_SENHA} caracteres`,
      atendido: senha.length >= COMPRIMENTO_MINIMO_SENHA,
    },
    {
      id: 'letraMaiuscula',
      rotulo: 'Pelo menos uma letra maiúscula (A–Z)',
      atendido: /[A-Z]/.test(senha),
    },
    {
      id: 'letraMinuscula',
      rotulo: 'Pelo menos uma letra minúscula (a–z)',
      atendido: /[a-z]/.test(senha),
    },
    {
      id: 'numero',
      rotulo: 'Pelo menos um número (0–9)',
      atendido: /\d/.test(senha),
    },
    {
      id: 'caractereEspecial',
      rotulo: 'Pelo menos um caractere especial (!@#$%...)',
      atendido: /[^A-Za-z0-9\s]/.test(senha),
    },
  ];

  const quantidadeAtendida = requisitos.filter((item) => item.atendido).length;
  const totalRequisitos = requisitos.length;
  const valida = quantidadeAtendida === totalRequisitos;

  if (!senha) {
    return {
      requisitos,
      quantidadeAtendida: 0,
      totalRequisitos,
      valida: false,
      nivel: 'VAZIA',
      rotuloNivel: 'Não informada',
    };
  }

  if (valida) {
    return {
      requisitos,
      quantidadeAtendida,
      totalRequisitos,
      valida: true,
      nivel: 'FORTE',
      rotuloNivel: 'Forte (atende todos os requisitos)',
    };
  }

  if (quantidadeAtendida >= 3) {
    return {
      requisitos,
      quantidadeAtendida,
      totalRequisitos,
      valida: false,
      nivel: 'MEDIA',
      rotuloNivel: 'Intermediária (faltam requisitos)',
    };
  }

  return {
    requisitos,
    quantidadeAtendida,
    totalRequisitos,
    valida: false,
    nivel: 'FRACA',
    rotuloNivel: 'Fraca (não atende aos requisitos mínimos)',
  };
}

export function validarFormularioRedefinicao(
  novaSenha: string,
  confirmarNovaSenha: string,
): ErrosFormularioRedefinicao {
  const erros: ErrosFormularioRedefinicao = {};
  const avaliacao = avaliarRequisitosSenha(novaSenha);

  if (!novaSenha) {
    erros.novaSenha = 'Informe sua nova senha.';
  } else if (!avaliacao.valida) {
    erros.novaSenha = 'A nova senha ainda não atende a todos os requisitos mínimos de segurança.';
  }

  if (!confirmarNovaSenha) {
    erros.confirmarNovaSenha = 'Confirme a nova senha digitada.';
  } else if (novaSenha !== confirmarNovaSenha) {
    erros.confirmarNovaSenha = 'As senhas informadas não coincidem. Confira e digite novamente.';
  }

  return erros;
}

export function possuiErrosRedefinicao(erros: ErrosFormularioRedefinicao): boolean {
  return Boolean(erros.novaSenha || erros.confirmarNovaSenha);
}

function normalizarCampoRedefinicao(
  campoBruto: string,
): keyof ErrosFormularioRedefinicao | 'token' | null {
  const normalizado = campoBruto.trim().toLowerCase();
  if (
    normalizado === 'novasenha' ||
    normalizado === 'nova_senha' ||
    normalizado === 'senha' ||
    normalizado === 'password'
  ) {
    return 'novaSenha';
  }
  if (
    normalizado === 'confirmarnovasenha' ||
    normalizado === 'confirmar_nova_senha' ||
    normalizado === 'confirmacaosenha'
  ) {
    return 'confirmarNovaSenha';
  }
  if (normalizado === 'token') {
    return 'token';
  }
  return null;
}

function textoIndicaTokenInvalido(texto: string): boolean {
  const normalizado = texto.toLowerCase();
  return PALAVRAS_CHAVE_TOKEN_INVALIDO.some((palavra) => normalizado.includes(palavra));
}

/**
 * Mapeia falhas da solicitação de recuperação (`POST /api/v1/autenticacao/esqueci-senha`).
 *
 * Prevenção contra enumeração de usuários:
 * - Caso a API responda `404` por qualquer razão, retorna `null` para que a UI
 *   exiba a mesma confirmação neutra de sucesso sem revelar se o e-mail existe.
 */
export function mapearErroRecuperacaoSenhaRfc7807(
  erro: unknown,
): { alerta: AlertaAutenticacao; errosCampo: ErrosFormularioRecuperacao } | null {
  if (!(erro instanceof ApiError)) {
    return {
      alerta: {
        variante: 'danger',
        titulo: 'Não foi possível enviar a solicitação',
        mensagem:
          'Ocorreu uma falha inesperada ao solicitar a recuperação de senha. Tente novamente em instantes.',
      },
      errosCampo: {},
    };
  }

  // Prevenção de enumeração: nunca diferenciar e-mail inexistente de e-mail válido
  if (erro.status === 404 || erro.code === 'NOT_FOUND') {
    return null;
  }

  const problema = extrairProblemaRfc7807(erro.details);
  const detalheLegivel = extrairDetalheLegivelRfc7807(problema);

  if (erro.status === 429 || erro.code === 'RATE_LIMITED') {
    return {
      alerta: {
        variante: 'warning',
        titulo: 'Muitas solicitações consecutivas',
        mensagem:
          detalheLegivel ??
          'Você atingiu o limite temporário de solicitações de recuperação. Aguarde um minuto antes de tentar novamente.',
      },
      errosCampo: {},
    };
  }

  if (erro.status === 400 || erro.status === 422 || erro.code === 'VALIDATION_ERROR') {
    return {
      alerta: {
        variante: 'danger',
        titulo: 'E-mail inválido',
        mensagem:
          detalheLegivel ?? 'Verifique o endereço de e-mail informado e tente novamente.',
      },
      errosCampo: {
        email: detalheLegivel ?? 'Informe um endereço de e-mail válido.',
      },
    };
  }

  if (erro.status === 503) {
    return {
      alerta: {
        variante: 'warning',
        titulo: 'Serviço de e-mail temporariamente indisponível',
        mensagem:
          detalheLegivel ??
          'Não foi possível processar o envio das instruções neste momento. Tente novamente em instantes.',
      },
      errosCampo: {},
    };
  }

  if (erro.code === 'TIMEOUT' || erro.code === 'NETWORK_ERROR') {
    return {
      alerta: {
        variante: 'warning',
        titulo: 'Sem conexão com o servidor',
        mensagem: erro.message,
      },
      errosCampo: {},
    };
  }

  return {
    alerta: {
      variante: 'danger',
      titulo: 'Não foi possível processar a solicitação',
      mensagem:
        detalheLegivel ??
        'Ocorreu uma indisponibilidade temporária no servidor. Tente novamente em instantes.',
    },
    errosCampo: {},
  };
}

/**
 * Mapeia falhas da redefinição com token (`POST /api/v1/autenticacao/redefinir-senha`),
 * diferenciando token expirado/já utilizado de erros de validação de campo e rate limit.
 */
export function mapearErroRedefinicaoSenhaRfc7807(erro: unknown): ErroRedefinicaoMapeado {
  if (!(erro instanceof ApiError)) {
    return {
      alerta: {
        variante: 'danger',
        titulo: 'Não foi possível redefinir a senha',
        mensagem:
          'Ocorreu uma falha inesperada ao gravar sua nova senha. Tente novamente em instantes.',
      },
      errosCampo: {},
      tokenInvalidoOuExpirado: false,
    };
  }

  const problema = extrairProblemaRfc7807(erro.details);
  const detalheLegivel = extrairDetalheLegivelRfc7807(problema);

  const todasViolacoes = extrairViolacoesRfc7807(erro.details, normalizarCampoRedefinicao);
  const { token: violacaoTokenTexto, ...errosCampo } = todasViolacoes;
  const violacaoExplicitaToken = Boolean(violacaoTokenTexto);

  const textoCombinadoProblema = [
    problema?.type ?? '',
    problema?.title ?? '',
    problema?.detail ?? '',
    erro.message,
  ].join(' ');

  const statusDeToken =
    erro.status === 410 || erro.status === 404 || erro.status === 401 || erro.status === 409;

  const tokenInvalidoPorConteudo =
    (erro.status === 400 || erro.status === 422) &&
    !possuiErrosRedefinicao(errosCampo) &&
    (violacaoExplicitaToken || textoIndicaTokenInvalido(textoCombinadoProblema));

  if (statusDeToken || tokenInvalidoPorConteudo) {
    return {
      alerta: {
        variante: 'warning',
        titulo: 'Link de redefinição expirado ou já utilizado',
        mensagem:
          detalheLegivel ??
          'Este link de redefinição não é mais válido, pois expirou ou já foi utilizado anteriormente. Solicite um novo link para definir sua senha.',
      },
      errosCampo: {},
      tokenInvalidoOuExpirado: true,
    };
  }

  if (erro.status === 429 || erro.code === 'RATE_LIMITED') {
    return {
      alerta: {
        variante: 'warning',
        titulo: 'Muitas tentativas consecutivas',
        mensagem:
          detalheLegivel ??
          'Você atingiu o limite temporário de tentativas. Aguarde um minuto antes de tentar novamente.',
      },
      errosCampo: {},
      tokenInvalidoOuExpirado: false,
    };
  }

  if (erro.status === 400 || erro.status === 422 || erro.code === 'VALIDATION_ERROR') {
    return {
      alerta: {
        variante: 'danger',
        titulo: 'Não foi possível validar a nova senha',
        mensagem:
          detalheLegivel ??
          'Verifique os requisitos mínimos de segurança e corrija os campos destacados.',
      },
      errosCampo,
      tokenInvalidoOuExpirado: false,
    };
  }

  if (erro.code === 'TIMEOUT' || erro.code === 'NETWORK_ERROR') {
    return {
      alerta: {
        variante: 'warning',
        titulo: 'Sem conexão com o servidor',
        mensagem: erro.message,
      },
      errosCampo: {},
      tokenInvalidoOuExpirado: false,
    };
  }

  return {
    alerta: {
      variante: 'danger',
      titulo: 'Falha ao redefinir senha',
      mensagem:
        detalheLegivel ??
        'Não foi possível concluir a redefinição devido a uma indisponibilidade temporária. Tente novamente em instantes.',
    },
    errosCampo: {},
    tokenInvalidoOuExpirado: false,
  };
}
