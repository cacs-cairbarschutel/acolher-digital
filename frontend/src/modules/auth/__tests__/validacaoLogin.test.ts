import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../shared/api/httpClient';
import { ROLES } from '../../../shared/types/auth';
import {
  decodificarClaimsJwtSeguro,
  mapearErroAutenticacaoRfc7807,
  normalizarCodigoOtp,
  obterRotaInicialPorPerfil,
  validarCredenciaisLogin,
  validarTokensMfa,
} from '../utils/validacaoLogin';

function gerarJwtTeste(carga: Record<string, unknown>): string {
  const codificar = (objeto: Record<string, unknown>) =>
    globalThis
      .btoa(JSON.stringify(objeto))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');

  return `${codificar({ alg: 'HS256', typ: 'JWT' })}.${codificar(carga)}.assinatura`;
}

describe('validacaoLogin — regras de credenciais, MFA, RFC 7807 e redirecionamento RBAC', () => {
  it('valida formato de e-mail e preenchimento de senha', () => {
    expect(validarCredenciaisLogin('', '')).toEqual({
      email: 'Informe seu e-mail institucional.',
      senha: 'Informe sua senha de acesso.',
    });

    expect(validarCredenciaisLogin('email-invalido', 'segredo123')).toEqual({
      email: 'Informe um endereço de e-mail válido (ex.: nome@cacs.org.br).',
    });

    expect(validarCredenciaisLogin('coord@cacs.org.br', 'segredo123')).toEqual({});
  });

  it('normaliza e valida códigos OTP de 6 dígitos para Dupla Custódia', () => {
    expect(normalizarCodigoOtp('12a-34b 5678')).toBe('123456');

    expect(validarTokensMfa('123', '')).toEqual({
      token1: 'Informe o primeiro código numérico de 6 dígitos.',
      token2: 'Informe o segundo código numérico de 6 dígitos.',
    });

    expect(validarTokensMfa('123456', '654321')).toEqual({});
  });

  it('diferencia HTTP 401 (credenciais inválidas) de HTTP 423 Locked (conta bloqueada) no padrão RFC 7807', () => {
    const erro401 = new ApiError('E-mail ou senha incorretos.', 401, 'UNAUTHORIZED', {
      status: 401,
      title: 'Unauthorized',
      detail: 'E-mail ou senha incorretos.',
    });

    const erro423 = new ApiError('Conta bloqueada.', 423, 'LOCKED', {
      status: 423,
      title: 'Locked',
      detail: 'Conta temporariamente bloqueada por 15 minutos após 3 tentativas inválidas.',
    });

    const mapeado401 = mapearErroAutenticacaoRfc7807(erro401, 'CREDENCIAIS');
    const mapeado423 = mapearErroAutenticacaoRfc7807(erro423, 'CREDENCIAIS');

    expect(mapeado401.alerta).toEqual({
      variante: 'danger',
      titulo: 'Credenciais inválidas',
      mensagem: 'E-mail ou senha incorretos.',
    });

    expect(mapeado423.alerta).toEqual({
      variante: 'warning',
      titulo: 'Conta temporariamente bloqueada',
      mensagem: 'Conta temporariamente bloqueada por 15 minutos após 3 tentativas inválidas.',
    });
  });

  it('extrai violações de campo em RFC 7807 (400/422) e diferencia erro 401 na etapa MFA', () => {
    const erroValidacao = new ApiError('Dados inválidos', 422, 'VALIDATION_ERROR', {
      status: 422,
      detail: 'Corrija os campos indicados.',
      violacoes: [
        { campo: 'email', mensagem: 'Formato de e-mail inválido.' },
        { campo: 'token1', mensagem: 'Código expirado.' },
      ],
    });

    const mapeadoValidacao = mapearErroAutenticacaoRfc7807(erroValidacao, 'CREDENCIAIS');
    expect(mapeadoValidacao.errosCampo).toEqual({
      email: 'Formato de e-mail inválido.',
      token1: 'Código expirado.',
    });

    const erroMfa401 = new ApiError('Unauthorized', 401, 'UNAUTHORIZED', {
      status: 401,
      detail: 'Unauthorized',
    });
    const mapeadoMfa = mapearErroAutenticacaoRfc7807(erroMfa401, 'VERIFICACAO_MFA');
    expect(mapeadoMfa.alerta.titulo).toBe('Códigos de verificação inválidos');
    expect(mapeadoMfa.alerta.mensagem).toContain('inválidos ou expiraram');
  });

  it('decodifica claims básicas de JWT sem lançar exceção em tokens malformados', () => {
    const jwt = gerarJwtTeste({
      sub: 'admin@cacs.org.br',
      uid: 'usr-admin-1',
      role: ROLES.ADMIN_TI,
      exp: 1893456000,
    });

    expect(decodificarClaimsJwtSeguro(jwt)).toEqual({
      sub: 'admin@cacs.org.br',
      uid: 'usr-admin-1',
      nome: undefined,
      perfil: ROLES.ADMIN_TI,
      exp: 1893456000,
    });

    expect(decodificarClaimsJwtSeguro('token-invalido')).toBeNull();
  });

  it('redireciona para a rota de origem apenas quando autorizada ao perfil RBAC', () => {
    expect(obterRotaInicialPorPerfil(ROLES.COORDENACAO_TECNICA, '/fila-triagem')).toBe(
      '/fila-triagem',
    );
    // ADMIN_TI não possui acesso a /pacientes; deve cair na rota inicial do perfil (/inicio)
    expect(obterRotaInicialPorPerfil(ROLES.ADMIN_TI, '/pacientes')).toBe('/inicio');
    // Rejeita Open Redirect externo
    expect(obterRotaInicialPorPerfil(ROLES.PSICOLOGO_VOLUNTARIO, 'https://malicioso.test')).toBe(
      '/inicio',
    );
  });
});
