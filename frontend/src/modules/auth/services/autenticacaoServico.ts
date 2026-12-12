import { isValidRole } from '../../../config/roles';
import { ApiError, apiClient } from '../../../shared/api/httpClient';
import type { Role } from '../../../shared/types/auth';
import type {
  CredenciaisLoginDTO,
  DesafioMfaDTO,
  RedefinirSenhaDTO,
  RespostaAutenticacaoDTO,
  ResultadoAutenticacao,
  SolicitarRecuperacaoSenhaDTO,
  UsuarioAutenticadoDTO,
  VerificacaoMfaDTO,
} from '../types/autenticacao';
import { decodificarClaimsJwtSeguro } from '../utils/validacaoLogin';

export const ROTAS_AUTENTICACAO = {
  login: '/api/v1/autenticacao/login',
  verificarMfa: '/api/v1/autenticacao/mfa/verificar',
  esqueciSenha: '/api/v1/autenticacao/esqueci-senha',
  redefinirSenha: '/api/v1/autenticacao/redefinir-senha',
} as const;

function extrairRegistroObjeto(valor: unknown): Record<string, unknown> | null {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) {
    return null;
  }
  return valor as Record<string, unknown>;
}

function extrairTextoNaoVazio(valor: unknown): string | undefined {
  if (typeof valor !== 'string') return undefined;
  const limpo = valor.trim();
  return limpo.length > 0 ? limpo : undefined;
}

function extrairDestinatariosMascarados(valor: unknown): readonly string[] | undefined {
  if (!Array.isArray(valor)) return undefined;
  const lista = valor
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim());
  return lista.length > 0 ? lista : undefined;
}

function normalizarDesafioMfa(registro: Record<string, unknown>): DesafioMfaDTO | null {
  const tokenDesafioMfa = extrairTextoNaoVazio(registro.tokenDesafioMfa);
  if (!tokenDesafioMfa) {
    return null;
  }

  return {
    tokenDesafioMfa,
    mensagem: extrairTextoNaoVazio(registro.mensagem ?? registro.message),
    destinatariosMascarados: extrairDestinatariosMascarados(
      registro.destinatariosMascarados ?? registro.emailsMascarados,
    ),
    expiraEmSegundos:
      typeof registro.expiraEmSegundos === 'number' && registro.expiraEmSegundos > 0
        ? registro.expiraEmSegundos
        : undefined,
  };
}

function resolverPerfilAutenticado(
  registroRaiz: Record<string, unknown>,
  registroUsuario: Record<string, unknown> | null,
  perfilJwt?: Role,
): Role | null {
  const candidatos = [
    registroUsuario?.perfil,
    registroUsuario?.role,
    registroRaiz.perfil,
    registroRaiz.role,
    perfilJwt,
  ];

  for (const candidato of candidatos) {
    if (isValidRole(candidato)) {
      return candidato;
    }
  }

  return null;
}

function normalizarRespostaAutenticacao(
  respostaBruta: unknown,
  emailFallback?: string,
): RespostaAutenticacaoDTO {
  const registro = extrairRegistroObjeto(respostaBruta);
  if (!registro) {
    throw new ApiError(
      'Resposta de autenticação em formato inválido.',
      500,
      'SERVER_ERROR',
      respostaBruta,
    );
  }

  const tokenAcesso = extrairTextoNaoVazio(
    registro.tokenAcesso ?? registro.accessToken ?? registro.token,
  );

  if (!tokenAcesso) {
    throw new ApiError(
      'O servidor não retornou o token de acesso esperado.',
      500,
      'SERVER_ERROR',
      respostaBruta,
    );
  }

  const claimsJwt = decodificarClaimsJwtSeguro(tokenAcesso);
  const registroUsuario = extrairRegistroObjeto(registro.usuario ?? registro.user);
  const perfil = resolverPerfilAutenticado(registro, registroUsuario, claimsJwt?.perfil);

  if (!perfil) {
    throw new ApiError(
      'Não foi possível identificar o perfil de acesso autorizado para esta conta.',
      500,
      'SERVER_ERROR',
      respostaBruta,
    );
  }

  const emailResolvido =
    extrairTextoNaoVazio(registroUsuario?.email ?? registro.email ?? claimsJwt?.sub) ??
    emailFallback ??
    '';

  const nomeResolvido =
    extrairTextoNaoVazio(registroUsuario?.nome ?? registro.nome ?? claimsJwt?.nome) ??
    (emailResolvido.split('@')[0] || 'Usuário autenticado');

  const idResolvido =
    extrairTextoNaoVazio(registroUsuario?.id ?? registro.id ?? claimsJwt?.uid) ??
    emailResolvido;

  const usuario: UsuarioAutenticadoDTO = {
    id: idResolvido,
    nome: nomeResolvido,
    email: emailResolvido,
    perfil,
    identificadorProfissional: extrairTextoNaoVazio(
      registroUsuario?.identificadorProfissional ?? registro.identificadorProfissional,
    ),
    unidade: extrairTextoNaoVazio(registroUsuario?.unidade ?? registro.unidade),
  };

  return {
    tokenAcesso,
    tipoToken: extrairTextoNaoVazio(registro.tipoToken ?? registro.tokenType) ?? 'Bearer',
    expiraEm: extrairTextoNaoVazio(registro.expiraEm ?? registro.expiresAt),
    usuario,
  };
}

export async function autenticarComCredenciais(
  credenciais: CredenciaisLoginDTO,
): Promise<ResultadoAutenticacao> {
  const carga = {
    email: credenciais.email.trim(),
    senha: credenciais.senha,
  };

  const respostaBruta = await apiClient.post<unknown>(ROTAS_AUTENTICACAO.login, carga, {
    skipAuth: true,
    skipAuthRefresh: true,
  });

  const registro = extrairRegistroObjeto(respostaBruta);
  if (registro) {
    const desafio = normalizarDesafioMfa(registro);
    if (desafio) {
      return {
        tipo: 'DESAFIO_MFA',
        desafio,
      };
    }
  }

  return {
    tipo: 'SUCESSO',
    dados: normalizarRespostaAutenticacao(respostaBruta, carga.email),
  };
}

export async function verificarCodigoMfa(
  verificacao: VerificacaoMfaDTO,
  emailFallback?: string,
): Promise<RespostaAutenticacaoDTO> {
  const respostaBruta = await apiClient.post<unknown>(
    ROTAS_AUTENTICACAO.verificarMfa,
    {
      tokenDesafioMfa: verificacao.tokenDesafioMfa,
      token1: verificacao.token1,
      token2: verificacao.token2,
    },
    {
      skipAuth: true,
      skipAuthRefresh: true,
    },
  );

  return normalizarRespostaAutenticacao(respostaBruta, emailFallback);
}

export async function solicitarRecuperacaoSenha(
  requisicao: SolicitarRecuperacaoSenhaDTO,
): Promise<void> {
  await apiClient.post<void>(
    ROTAS_AUTENTICACAO.esqueciSenha,
    {
      email: requisicao.email.trim(),
    },
    {
      skipAuth: true,
      skipAuthRefresh: true,
    },
  );
}

export async function redefinirSenhaComToken(
  requisicao: RedefinirSenhaDTO,
): Promise<void> {
  await apiClient.post<void>(
    ROTAS_AUTENTICACAO.redefinirSenha,
    {
      token: requisicao.token.trim(),
      novaSenha: requisicao.novaSenha,
      confirmarNovaSenha: requisicao.confirmarNovaSenha,
    },
    {
      skipAuth: true,
      skipAuthRefresh: true,
    },
  );
}
