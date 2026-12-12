import { getNavigationItemByRoute } from '../../../config/navigation';
import { roleSatisfiesRequirement } from '../../../config/permissions';
import { getRoleMetadata, isValidRole } from '../../../config/roles';
import { ApiError } from '../../../shared/api/httpClient';
import {
  extrairDetalheLegivelRfc7807,
  extrairProblemaRfc7807,
  extrairViolacoesRfc7807,
} from '../../../shared/api/problemaRfc7807';
import type { Role } from '../../../shared/types/auth';
import { isValidEmail } from '../../../shared/utils/document';
import { resolveSafeRedirectPath } from '../../../shared/utils/navigation';
import type {
  ErroAutenticacaoMapeado,
  ErrosFormularioLogin,
  EtapaLogin,
} from '../types/autenticacao';

const TAMANHO_CODIGO_OTP = 6;

export interface ClaimsJwtDecodificadas {
  sub?: string;
  uid?: string;
  nome?: string;
  perfil?: Role;
  exp?: number;
}

export function validarCredenciaisLogin(email: string, senha: string): ErrosFormularioLogin {
  const erros: ErrosFormularioLogin = {};
  const emailNormalizado = email.trim();

  if (!emailNormalizado) {
    erros.email = 'Informe seu e-mail institucional.';
  } else if (!isValidEmail(emailNormalizado)) {
    erros.email = 'Informe um endereço de e-mail válido (ex.: nome@cacs.org.br).';
  }

  if (!senha.trim()) {
    erros.senha = 'Informe sua senha de acesso.';
  }

  return erros;
}

export function normalizarCodigoOtp(valor: string): string {
  return valor.replace(/\D/g, '').slice(0, TAMANHO_CODIGO_OTP);
}

export function validarTokensMfa(token1: string, token2: string): ErrosFormularioLogin {
  const erros: ErrosFormularioLogin = {};
  const primeiroNormalizado = normalizarCodigoOtp(token1);
  const segundoNormalizado = normalizarCodigoOtp(token2);

  if (primeiroNormalizado.length !== TAMANHO_CODIGO_OTP) {
    erros.token1 = 'Informe o primeiro código numérico de 6 dígitos.';
  }

  if (segundoNormalizado.length !== TAMANHO_CODIGO_OTP) {
    erros.token2 = 'Informe o segundo código numérico de 6 dígitos.';
  }

  return erros;
}

export function possuiErrosFormulario(erros: ErrosFormularioLogin): boolean {
  return Boolean(erros.email || erros.senha || erros.token1 || erros.token2);
}

function normalizarNomeCampo(campoBruto: string): keyof ErrosFormularioLogin | null {
  const normalizado = campoBruto.trim().toLowerCase();
  if (normalizado === 'email' || normalizado === 'e-mail' || normalizado === 'username') {
    return 'email';
  }
  if (normalizado === 'senha' || normalizado === 'password') {
    return 'senha';
  }
  if (normalizado === 'token1' || normalizado === 'codigo1') {
    return 'token1';
  }
  if (normalizado === 'token2' || normalizado === 'codigo2') {
    return 'token2';
  }
  return null;
}

export function mapearErroAutenticacaoRfc7807(
  erro: unknown,
  etapa: EtapaLogin,
): ErroAutenticacaoMapeado {
  if (!(erro instanceof ApiError)) {
    return {
      alerta: {
        variante: 'danger',
        titulo: 'Não foi possível concluir o acesso',
        mensagem:
          'Ocorreu uma falha inesperada durante a autenticação. Tente novamente em instantes.',
      },
      errosCampo: {},
    };
  }

  const problema = extrairProblemaRfc7807(erro.details);
  const detalheLegivel = extrairDetalheLegivelRfc7807(problema);

  if (erro.status === 423 || erro.code === 'LOCKED') {
    return {
      alerta: {
        variante: 'warning',
        titulo: 'Conta temporariamente bloqueada',
        mensagem:
          detalheLegivel ??
          'Sua conta foi bloqueada temporariamente por excesso de tentativas inválidas. Aguarde 15 minutos e tente novamente.',
      },
      errosCampo: {},
    };
  }

  if (erro.status === 401 || erro.code === 'UNAUTHORIZED') {
    if (etapa === 'VERIFICACAO_MFA') {
      return {
        alerta: {
          variante: 'danger',
          titulo: 'Códigos de verificação inválidos',
          mensagem:
            detalheLegivel ??
            'Um ou ambos os códigos informados são inválidos ou expiraram. Solicite um novo desafio ou confirme os códigos com os coordenadores.',
        },
        errosCampo: {},
      };
    }

    return {
      alerta: {
        variante: 'danger',
        titulo: 'Credenciais inválidas',
        mensagem:
          detalheLegivel ??
          'E-mail ou senha incorretos. Confira os dados informados e tente novamente.',
      },
      errosCampo: {},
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
    };
  }

  if (erro.status === 400 || erro.status === 422 || erro.code === 'VALIDATION_ERROR') {
    const errosCampo = extrairViolacoesRfc7807(erro.details, normalizarNomeCampo);

    return {
      alerta: {
        variante: 'danger',
        titulo: 'Dados inválidos',
        mensagem:
          detalheLegivel ??
          'Revise os campos destacados antes de enviar novamente.',
      },
      errosCampo,
    };
  }

  if (erro.status === 503) {
    return {
      alerta: {
        variante: 'warning',
        titulo: 'Serviço de verificação indisponível',
        mensagem:
          detalheLegivel ??
          'Não foi possível enviar os códigos de verificação por e-mail neste momento. Tente novamente em instantes.',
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
      titulo: 'Falha ao autenticar',
      mensagem:
        detalheLegivel ??
        'Não foi possível validar seu acesso devido a uma indisponibilidade temporária. Tente novamente em instantes.',
    },
    errosCampo: {},
  };
}

export function decodificarClaimsJwtSeguro(token: string): ClaimsJwtDecodificadas | null {
  const partes = token.split('.');
  if (partes.length < 2 || !partes[1]) {
    return null;
  }

  try {
    const base64Normalizado = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const preenchimento = base64Normalizado.length % 4;
    const base64Completo =
      preenchimento === 0
        ? base64Normalizado
        : `${base64Normalizado}${'='.repeat(4 - preenchimento)}`;

    const binario = globalThis.atob(base64Completo);
    const bytes = Uint8Array.from(binario, (caractere) => caractere.charCodeAt(0));
    const textoJson = new TextDecoder().decode(bytes);
    const carga: unknown = JSON.parse(textoJson);

    if (typeof carga !== 'object' || carga === null || Array.isArray(carga)) {
      return null;
    }

    const registro = carga as Record<string, unknown>;
    const perfilBruto = registro.perfil ?? registro.role;
    const perfil = isValidRole(perfilBruto) ? perfilBruto : undefined;

    return {
      sub: typeof registro.sub === 'string' ? registro.sub : undefined,
      uid: typeof registro.uid === 'string' ? registro.uid : undefined,
      nome: typeof registro.nome === 'string' ? registro.nome : undefined,
      perfil,
      exp: typeof registro.exp === 'number' ? registro.exp : undefined,
    };
  } catch {
    return null;
  }
}

export function obterRotaInicialPorPerfil(perfil: Role, rotaOrigem?: unknown): string {
  const rotaPadraoPerfil = getRoleMetadata(perfil).rotaInicial;
  const rotaSegura = resolveSafeRedirectPath(rotaOrigem, '');

  if (!rotaSegura) {
    return rotaPadraoPerfil;
  }

  const caminhoBase = rotaSegura.split(/[?#]/)[0] ?? '';
  const itemNavegacao = getNavigationItemByRoute(caminhoBase);

  if (itemNavegacao && roleSatisfiesRequirement(perfil, itemNavegacao.access)) {
    return rotaSegura;
  }

  return rotaPadraoPerfil;
}
