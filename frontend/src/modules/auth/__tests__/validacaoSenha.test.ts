import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../shared/api/httpClient';
import {
  avaliarRequisitosSenha,
  mapearErroRecuperacaoSenhaRfc7807,
  mapearErroRedefinicaoSenhaRfc7807,
  validarEmailRecuperacao,
  validarFormularioRedefinicao,
} from '../utils/validacaoSenha';

describe('validacaoSenha — política de senha, anti-enumeração e erros RFC 7807', () => {
  it('valida e-mail institucional/cadastrado na recuperação de senha', () => {
    expect(validarEmailRecuperacao('')).toEqual({
      email: 'Informe seu e-mail institucional ou cadastrado.',
    });
    expect(validarEmailRecuperacao('sem-arroba')).toEqual({
      email: 'Informe um endereço de e-mail válido (ex.: nome@cacs.org.br).',
    });
    expect(validarEmailRecuperacao('voluntario@cacs.org.br')).toEqual({});
  });

  it('avalia progressivamente os 5 requisitos mínimos de segurança da senha', () => {
    const vazia = avaliarRequisitosSenha('');
    expect(vazia.nivel).toBe('VAZIA');
    expect(vazia.valida).toBe(false);
    expect(vazia.quantidadeAtendida).toBe(0);

    const fraca = avaliarRequisitosSenha('abc');
    expect(fraca.nivel).toBe('FRACA');
    expect(fraca.valida).toBe(false);

    const media = avaliarRequisitosSenha('Abcdef12');
    expect(media.nivel).toBe('MEDIA');
    expect(media.valida).toBe(false);
    expect(media.quantidadeAtendida).toBe(4);

    const forte = avaliarRequisitosSenha('Cacs@2026');
    expect(forte.nivel).toBe('FORTE');
    expect(forte.valida).toBe(true);
    expect(forte.quantidadeAtendida).toBe(5);
  });

  it('exige complexidade mínima e igualdade entre novaSenha e confirmarNovaSenha', () => {
    expect(validarFormularioRedefinicao('fraca', 'fraca')).toEqual({
      novaSenha: 'A nova senha ainda não atende a todos os requisitos mínimos de segurança.',
    });

    expect(validarFormularioRedefinicao('Cacs@2026', 'Cacs@2027')).toEqual({
      confirmarNovaSenha: 'As senhas informadas não coincidem. Confira e digite novamente.',
    });

    expect(validarFormularioRedefinicao('Cacs@2026', 'Cacs@2026')).toEqual({});
  });

  it('retorna null em HTTP 404 na recuperação para evitar enumeração de contas', () => {
    const erro404 = new ApiError('Usuário não encontrado', 404, 'NOT_FOUND', {
      status: 404,
      detail: 'Conta inexistente.',
    });
    expect(mapearErroRecuperacaoSenhaRfc7807(erro404)).toBeNull();

    const erro429 = new ApiError('Muitas solicitações', 429, 'RATE_LIMITED', {
      status: 429,
      detail: 'Aguarde 60 segundos.',
    });
    expect(mapearErroRecuperacaoSenhaRfc7807(erro429)?.alerta).toEqual({
      variante: 'warning',
      titulo: 'Muitas solicitações consecutivas',
      mensagem: 'Aguarde 60 segundos.',
    });
  });

  it('identifica token expirado ou já utilizado em RFC 7807 (410, 409, 400/422 com menção a token)', () => {
    const erro410 = new ApiError('Gone', 410, 'UNKNOWN_ERROR', {
      status: 410,
      title: 'Token expirado',
      detail: 'O link de redefinição expirou após 30 minutos.',
    });
    const mapeado410 = mapearErroRedefinicaoSenhaRfc7807(erro410);
    expect(mapeado410.tokenInvalidoOuExpirado).toBe(true);
    expect(mapeado410.alerta.mensagem).toBe('O link de redefinição expirou após 30 minutos.');

    const erro400TokenUsado = new ApiError('Token já utilizado', 400, 'VALIDATION_ERROR', {
      status: 400,
      type: 'https://acolherdigital.cacs.org.br/erros/token-ja-utilizado',
      detail: 'Este token de recuperação já foi utilizado.',
    });
    const mapeado400 = mapearErroRedefinicaoSenhaRfc7807(erro400TokenUsado);
    expect(mapeado400.tokenInvalidoOuExpirado).toBe(true);

    const erro422Campo = new ApiError('Senha inválida', 422, 'VALIDATION_ERROR', {
      status: 422,
      detail: 'A nova senha não pode ser igual à senha anterior.',
      violacoes: [{ campo: 'novaSenha', mensagem: 'Escolha uma senha diferente da anterior.' }],
    });
    const mapeadoCampo = mapearErroRedefinicaoSenhaRfc7807(erro422Campo);
    expect(mapeadoCampo.tokenInvalidoOuExpirado).toBe(false);
    expect(mapeadoCampo.errosCampo).toEqual({
      novaSenha: 'Escolha uma senha diferente da anterior.',
    });
  });
});
