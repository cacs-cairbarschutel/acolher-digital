import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiClient, registerApiHandlers, resetApiClientState } from '../httpClient';

describe('httpClient (integração Spring Security + JWT)', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetApiClientState();
    registerApiHandlers({
      getAccessToken: undefined,
      onRefreshToken: undefined,
      onUnauthorized: undefined,
      onForbidden: undefined,
    });
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('anexa Authorization Bearer a partir de getAccessToken em memória e respeita skipAuth', async () => {
    registerApiHandlers({ getAccessToken: () => 'jwt-em-memoria-123' });

    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );
    globalThis.fetch = fetchMock;

    await apiClient.get('/privado');
    const firstHeaders = fetchMock.mock.calls[0]?.[1]?.headers as Headers;
    expect(firstHeaders.get('Authorization')).toBe('Bearer jwt-em-memoria-123');

    await apiClient.get('/publico', { skipAuth: true });
    const secondHeaders = fetchMock.mock.calls[1]?.[1]?.headers as Headers;
    expect(secondHeaders.get('Authorization')).toBeNull();
  });

  it('executa refresh token em single-flight (mutex) para múltiplos 401 concorrentes e reenvia com novo token', async () => {
    let currentToken = 'token-expirado';
    const onUnauthorized = vi.fn();
    const onRefreshToken = vi.fn(async () => {
      currentToken = 'token-renovado';
      return currentToken;
    });

    registerApiHandlers({
      getAccessToken: () => currentToken,
      onRefreshToken,
      onUnauthorized,
    });

    globalThis.fetch = vi.fn().mockImplementation((_url, init?: RequestInit) => {
      const headers = init?.headers as Headers;
      if (headers.get('Authorization') === 'Bearer token-renovado') {
        return Promise.resolve(
          new Response(JSON.stringify({ status: 'ok' }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ message: 'Token expirado' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        }),
      );
    });

    const [res1, res2] = await Promise.all([
      apiClient.get<{ status: string }>('/pacientes'),
      apiClient.get<{ status: string }>('/triagem'),
    ]);

    expect(res1.status).toBe('ok');
    expect(res2.status).toBe('ok');
    expect(onRefreshToken).toHaveBeenCalledTimes(1);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('aciona onUnauthorized sem loop quando refresh falha ou skipAuthRefresh está ativo', async () => {
    const onUnauthorized = vi.fn();
    const onRefreshToken = vi.fn(async () => null);
    registerApiHandlers({
      getAccessToken: () => 'token-invalido',
      onRefreshToken,
      onUnauthorized,
    });

    globalThis.fetch = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ message: 'Não autorizado' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );

    await expect(apiClient.get('/protegido')).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
    });
    expect(onRefreshToken).toHaveBeenCalledTimes(1);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    await expect(apiClient.post('/login', {}, { skipAuthRefresh: true })).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
    });
    expect(onRefreshToken).toHaveBeenCalledTimes(1);
    expect(onUnauthorized).toHaveBeenCalledTimes(2);
  });

  it('envia X-XSRF-TOKEN em métodos mutáveis quando cookie XSRF-TOKEN existe e omite em GET', async () => {
    document.cookie = 'XSRF-TOKEN=csrf-abc-123; path=/';

    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );
    globalThis.fetch = fetchMock;

    await apiClient.get('/consulta');
    const getHeaders = fetchMock.mock.calls[0]?.[1]?.headers as Headers;
    expect(getHeaders.get('X-XSRF-TOKEN')).toBeNull();

    await apiClient.post('/mutacao', { nome: 'teste' });
    const postHeaders = fetchMock.mock.calls[1]?.[1]?.headers as Headers;
    expect(postHeaders.get('X-XSRF-TOKEN')).toBe('csrf-abc-123');
  });

  it('mapeia HTTP 403 para FORBIDDEN preservando sessão (não aciona onUnauthorized)', async () => {
    const onUnauthorized = vi.fn();
    const onForbidden = vi.fn();
    registerApiHandlers({ onUnauthorized, onForbidden });

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: 'Sem permissão' }), {
        status: 403,
        headers: { 'content-type': 'application/json' },
      }),
    );

    await expect(apiClient.get('/restrito')).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });

    expect(onForbidden).toHaveBeenCalledTimes(1);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('mapeia HTTP 409 (CONFLICT) e HTTP 422 (VALIDATION_ERROR)', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({}), {
          status: 409,
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'CPF inválido' }), {
          status: 422,
          headers: { 'content-type': 'application/json' },
        }),
      );

    await expect(apiClient.post('/agendamentos', {})).rejects.toMatchObject({
      status: 409,
      code: 'CONFLICT',
    });

    await expect(apiClient.post('/pacientes', {})).rejects.toMatchObject({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'CPF inválido',
    });
  });

  it('interpreta RFC 7807 (application/problem+json) e mapeia HTTP 423 (LOCKED) e HTTP 429 (RATE_LIMITED)', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            type: 'https://acolherdigital.cacs.org.br/erros/conta-bloqueada',
            title: 'Conta bloqueada',
            status: 423,
            detail: 'Conta bloqueada por 15 minutos após 3 tentativas inválidas.',
          }),
          {
            status: 423,
            headers: { 'content-type': 'application/problem+json' },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            title: 'Limite excedido',
            status: 429,
            detail: 'Aguarde 60 segundos antes de tentar novamente.',
          }),
          {
            status: 429,
            headers: { 'content-type': 'application/problem+json; charset=utf-8' },
          },
        ),
      );

    await expect(
      apiClient.post('/api/v1/autenticacao/login', {}, { skipAuth: true, skipAuthRefresh: true }),
    ).rejects.toMatchObject({
      status: 423,
      code: 'LOCKED',
      message: 'Conta bloqueada por 15 minutos após 3 tentativas inválidas.',
    });

    await expect(
      apiClient.post('/api/v1/autenticacao/login', {}, { skipAuth: true, skipAuthRefresh: true }),
    ).rejects.toMatchObject({
      status: 429,
      code: 'RATE_LIMITED',
      message: 'Aguarde 60 segundos antes de tentar novamente.',
    });
  });

  it('não aciona onUnauthorized em HTTP 401 quando skipAuth está ativo (ex.: tentativa de login inválida)', async () => {
    const onUnauthorized = vi.fn();
    registerApiHandlers({ onUnauthorized });

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          title: 'Credenciais inválidas',
          status: 401,
          detail: 'E-mail ou senha incorretos.',
        }),
        {
          status: 401,
          headers: { 'content-type': 'application/problem+json' },
        },
      ),
    );

    await expect(
      apiClient.post('/api/v1/autenticacao/login', {}, { skipAuth: true, skipAuthRefresh: true }),
    ).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'E-mail ou senha incorretos.',
    });

    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('executa downloadBlob autenticado com Authorization Bearer e extrai nome do arquivo de Content-Disposition', async () => {
    registerApiHandlers({ getAccessToken: () => 'jwt-download-pdf' });

    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(pdfBytes, {
        status: 200,
        headers: {
          'content-type': 'application/pdf',
          'content-disposition': 'attachment; filename="Carteira_CRP_Voluntario.pdf"',
        },
      }),
    );
    globalThis.fetch = fetchMock;

    const result = await apiClient.downloadBlob('/api/v1/documentos/42/download');

    const sentHeaders = fetchMock.mock.calls[0]?.[1]?.headers as Headers;
    expect(sentHeaders.get('Authorization')).toBe('Bearer jwt-download-pdf');
    expect(result.filename).toBe('Carteira_CRP_Voluntario.pdf');
    expect(result.contentType).toContain('application/pdf');
    expect(result.blob.size).toBe(5);
  });

  it('aborta e lança ApiError com código TIMEOUT quando excede timeoutMs', async () => {
    vi.useFakeTimers();

    globalThis.fetch = vi.fn().mockImplementation((_url, init?: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    });

    const promise = apiClient.get('/lento', { timeoutMs: 250 });
    const assertion = expect(promise).rejects.toMatchObject({
      code: 'TIMEOUT',
      status: 0,
    });

    await vi.advanceTimersByTimeAsync(300);
    await assertion;
  });

  it('diferencia cancelamento explícito (ABORTED) de erro de rede', async () => {
    const externalController = new AbortController();

    globalThis.fetch = vi.fn().mockImplementation((_url, init?: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Cancelled', 'AbortError'));
        });
      });
    });

    const promise = apiClient.get('/cancelavel', {
      signal: externalController.signal,
      timeoutMs: 10_000,
    });
    externalController.abort();

    await expect(promise).rejects.toBeInstanceOf(ApiError);
    await expect(promise).rejects.toMatchObject({ code: 'ABORTED' });
  });
});
