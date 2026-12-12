import { env } from '../../config/env';

/**
 * Cliente HTTP centralizado baseado na Fetch API nativa.
 *
 * Preparado para integração com Spring Security + JWT sem presumir endpoints:
 * - Suporta injeção de `Authorization: Bearer <token>` a partir de memória (`getAccessToken`).
 * - Suporta renovação de sessão *single-flight* (mutex) em HTTP 401 (`onRefreshToken`),
 *   evitando múltiplas chamadas simultâneas de refresh e loops infinitos (`skipAuthRefresh`).
 * - Suporta envio automático de `X-XSRF-TOKEN` em métodos mutáveis quando o cookie
 *   `XSRF-TOKEN` do Spring Security (`CookieCsrfTokenRepository`) estiver presente.
 * - Preserva a distinção obrigatória entre HTTP 401 (sessão expirada/inválida)
 *   e HTTP 403 (usuário autenticado sem autorização — mantém sessão ativa).
 */

export type ApiErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'LOCKED'
  | 'RATE_LIMITED'
  | 'VALIDATION_ERROR'
  | 'SERVER_ERROR'
  | 'TIMEOUT'
  | 'ABORTED'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ApiErrorCode;
  public readonly details?: unknown;

  constructor(message: string, status: number, code: ApiErrorCode, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  /** Tempo máximo de espera da requisição em milissegundos (padrão: 15.000 ms). */
  timeoutMs?: number;
  /** Não anexa cabeçalho Authorization nesta requisição (ex.: rotas públicas). */
  skipAuth?: boolean;
  /** Não aciona fluxo de refresh token em caso de 401 (ex.: login ou próprio refresh). */
  skipAuthRefresh?: boolean;
}

export interface ApiHandlers {
  getAccessToken?: () => string | null;
  onRefreshToken?: () => Promise<string | null>;
  onUnauthorized?: () => void;
  onForbidden?: (error: ApiError) => void;
}

export interface ApiBlobResponse {
  blob: Blob;
  filename: string | null;
  contentType: string;
}

const DEFAULT_TIMEOUT_MS = 15_000;
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const API_BASE_URL = env.apiBaseUrl;

let registeredHandlers: ApiHandlers = {};
let activeRefreshPromise: Promise<string | null> | null = null;

/**
 * Registra callbacks globais de autenticação, renovação de token e tratamento 401/403.
 */
export function registerApiHandlers(handlers: ApiHandlers): void {
  registeredHandlers = { ...registeredHandlers, ...handlers };
}

/**
 * Limpa fila de refresh em memória (útil em logout e testes).
 */
export function resetApiClientState(): void {
  activeRefreshPromise = null;
}

function readCookieValue(name: string): string | null {
  if (typeof document === 'undefined' || !document.cookie) {
    return null;
  }
  const cookies = document.cookie.split(';');
  const prefix = `${name}=`;
  for (const rawCookie of cookies) {
    const trimmed = rawCookie.trim();
    if (trimmed.startsWith(prefix)) {
      try {
        return decodeURIComponent(trimmed.slice(prefix.length));
      } catch {
        return trimmed.slice(prefix.length);
      }
    }
  }
  return null;
}

function buildUrl(path: string, query?: ApiRequestOptions['query']): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const fullPath = `${API_BASE_URL}${normalizedPath}`;

  if (!query) return fullPath;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) {
      params.set(key, String(value));
    }
  }

  const queryString = params.toString();
  return queryString ? `${fullPath}?${queryString}` : fullPath;
}

function mapStatusToCode(status: number): ApiErrorCode {
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status === 423) return 'LOCKED';
  if (status === 429) return 'RATE_LIMITED';
  if (status === 400 || status === 422) return 'VALIDATION_ERROR';
  if (status >= 500) return 'SERVER_ERROR';
  return 'UNKNOWN_ERROR';
}

function getDefaultErrorMessage(status: number): string {
  if (status === 401) {
    return 'Sua sessão não está autenticada ou expirou. Faça login novamente para continuar.';
  }
  if (status === 403) {
    return 'Seu perfil não possui autorização para executar esta operação.';
  }
  if (status === 404) {
    return 'O recurso solicitado não foi encontrado.';
  }
  if (status === 409) {
    return 'Conflito de estado detectado (registro atualizado ou horário já ocupado). Atualize a tela e tente novamente.';
  }
  if (status === 423) {
    return 'Conta temporariamente bloqueada devido ao excesso de tentativas inválidas. Aguarde alguns minutos e tente novamente.';
  }
  if (status === 429) {
    return 'Muitas solicitações em pouco tempo. Aguarde um instante antes de tentar novamente.';
  }
  if (status === 400 || status === 422) {
    return 'Verifique os dados informados e corrija os campos destacados antes de tentar novamente.';
  }
  if (status >= 500) {
    return 'Não foi possível concluir a solicitação devido a uma indisponibilidade no servidor.';
  }
  return 'Não foi possível concluir a solicitação.';
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }

  const contentType = response.headers.get('content-type') ?? '';
  // Suporta application/json e RFC 7807 (application/problem+json)
  if (contentType.includes('application/json') || contentType.includes('+json')) {
    try {
      return await response.json();
    } catch {
      // Corpo declarado como JSON mas vazio ou malformado; tratado pelo chamador via status HTTP.
      return undefined;
    }
  }

  const text = await response.text();
  return text.length > 0 ? text : undefined;
}

function createAbortContext(externalSignal?: AbortSignal | null, timeoutMs?: number) {
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const effectiveTimeout = timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timeoutId =
    effectiveTimeout > 0
      ? globalThis.setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, effectiveTimeout)
      : null;

  const cleanup = () => {
    if (timeoutId !== null) {
      globalThis.clearTimeout(timeoutId);
    }
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  };

  return {
    signal: controller.signal,
    wasTimedOut: () => timedOut,
    cleanup,
  };
}

/**
 * Executa a renovação de token em modo single-flight (mutex), garantindo que
 * múltiplas requisições 401 concorrentes compartilhem uma única chamada de refresh.
 */
async function attemptSingleFlightRefresh(): Promise<string | null> {
  const refreshFn = registeredHandlers.onRefreshToken;
  if (!refreshFn) {
    return null;
  }

  if (!activeRefreshPromise) {
    activeRefreshPromise = refreshFn()
      .catch(() => null)
      .finally(() => {
        activeRefreshPromise = null;
      });
  }

  return activeRefreshPromise;
}

async function request<T>(
  path: string,
  options: ApiRequestOptions = {},
  isRetryAfterRefresh = false,
): Promise<T> {
  const {
    body,
    query,
    headers: customHeaders,
    timeoutMs,
    signal: externalSignal,
    skipAuth = false,
    skipAuthRefresh = false,
    method = 'GET',
    ...rest
  } = options;

  const normalizedMethod = method.toUpperCase();
  const headers = new Headers({
    Accept: 'application/json',
  });

  if (body !== undefined && !(body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (customHeaders) {
    new Headers(customHeaders).forEach((value, key) => {
      headers.set(key, value);
    });
  }

  if (!skipAuth && !headers.has('Authorization')) {
    const token = registeredHandlers.getAccessToken?.();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  // Envia X-XSRF-TOKEN em métodos mutáveis caso o Spring Security utilize CookieCsrfTokenRepository
  if (MUTATING_METHODS.has(normalizedMethod) && !headers.has('X-XSRF-TOKEN')) {
    const xsrfToken = readCookieValue('XSRF-TOKEN');
    if (xsrfToken) {
      headers.set('X-XSRF-TOKEN', xsrfToken);
    }
  }

  const abortCtx = createAbortContext(externalSignal, timeoutMs);
  let response: Response;

  try {
    response = await fetch(buildUrl(path, query), {
      ...rest,
      method: normalizedMethod,
      signal: abortCtx.signal,
      credentials: 'include',
      headers,
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    });
  } catch (error) {
    if (abortCtx.wasTimedOut()) {
      throw new ApiError(
        'O servidor demorou mais que o esperado para responder. Verifique sua conexão e tente novamente.',
        0,
        'TIMEOUT',
        error,
      );
    }
    if (abortCtx.signal.aborted) {
      throw new ApiError('Solicitação cancelada.', 0, 'ABORTED', error);
    }
    throw new ApiError(
      'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
      0,
      'NETWORK_ERROR',
      error,
    );
  } finally {
    abortCtx.cleanup();
  }

  // Tentativa transparente de renovação de token (single-flight) antes de invalidar a sessão
  if (
    response.status === 401 &&
    !skipAuth &&
    !skipAuthRefresh &&
    !isRetryAfterRefresh &&
    registeredHandlers.onRefreshToken
  ) {
    const refreshedToken = await attemptSingleFlightRefresh();
    if (refreshedToken) {
      const retryHeaders = new Headers(customHeaders);
      retryHeaders.set('Authorization', `Bearer ${refreshedToken}`);
      return request<T>(
        path,
        {
          ...options,
          headers: retryHeaders,
        },
        true,
      );
    }
  }

  const parsedBody = await parseResponseBody(response);

  if (!response.ok) {
    const bodyRecord =
      typeof parsedBody === 'object' && parsedBody !== null
        ? (parsedBody as Record<string, unknown>)
        : null;

    // Prioriza RFC 7807 (ProblemDetail: detail -> message -> title)
    const serverMessage =
      typeof bodyRecord?.detail === 'string' && bodyRecord.detail.trim()
        ? bodyRecord.detail.trim()
        : typeof bodyRecord?.message === 'string' && bodyRecord.message.trim()
          ? bodyRecord.message.trim()
          : typeof bodyRecord?.title === 'string' && bodyRecord.title.trim()
            ? bodyRecord.title.trim()
            : getDefaultErrorMessage(response.status);

    const apiError = new ApiError(
      serverMessage,
      response.status,
      mapStatusToCode(response.status),
      parsedBody,
    );

    if (response.status === 401 && !skipAuth) {
      registeredHandlers.onUnauthorized?.();
    } else if (response.status === 403) {
      // 403 preserva a sessão ativa e sinaliza falta de autorização
      registeredHandlers.onForbidden?.(apiError);
    }

    throw apiError;
  }

  return parsedBody as T;
}

export function extractFilenameFromContentDisposition(headerValue: string | null): string | null {
  if (!headerValue) return null;

  const utf8Match = /filename\*\s*=\s*UTF-8''([^;\r\n]+)/i.exec(headerValue);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim().replace(/^"|"$/g, ''));
    } catch {
      return utf8Match[1].trim().replace(/^"|"$/g, '');
    }
  }

  const basicMatch = /filename\s*=\s*"?([^";\r\n]+)"?/i.exec(headerValue);
  if (basicMatch?.[1]) {
    return basicMatch[1].trim();
  }

  return null;
}

async function requestBlob(
  path: string,
  options: Omit<ApiRequestOptions, 'method' | 'body'> = {},
  isRetryAfterRefresh = false,
): Promise<ApiBlobResponse> {
  const {
    query,
    headers: customHeaders,
    timeoutMs,
    signal: externalSignal,
    skipAuth = false,
    skipAuthRefresh = false,
    ...rest
  } = options;

  const headers = new Headers({
    Accept: 'application/pdf, application/octet-stream, application/problem+json, application/json',
  });

  if (customHeaders) {
    new Headers(customHeaders).forEach((value, key) => {
      headers.set(key, value);
    });
  }

  if (!skipAuth && !headers.has('Authorization')) {
    const token = registeredHandlers.getAccessToken?.();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const abortCtx = createAbortContext(externalSignal, timeoutMs);
  let response: Response;

  try {
    response = await fetch(buildUrl(path, query), {
      ...rest,
      method: 'GET',
      signal: abortCtx.signal,
      credentials: 'include',
      headers,
    });
  } catch (error) {
    if (abortCtx.wasTimedOut()) {
      throw new ApiError(
        'O servidor demorou mais que o esperado para entregar o documento. Tente novamente.',
        0,
        'TIMEOUT',
        error,
      );
    }
    if (abortCtx.signal.aborted) {
      throw new ApiError('Download cancelado.', 0, 'ABORTED', error);
    }
    throw new ApiError(
      'Não foi possível conectar ao servidor para baixar o documento. Verifique sua conexão e tente novamente.',
      0,
      'NETWORK_ERROR',
      error,
    );
  } finally {
    abortCtx.cleanup();
  }

  if (
    response.status === 401 &&
    !skipAuth &&
    !skipAuthRefresh &&
    !isRetryAfterRefresh &&
    registeredHandlers.onRefreshToken
  ) {
    const refreshedToken = await attemptSingleFlightRefresh();
    if (refreshedToken) {
      const retryHeaders = new Headers(customHeaders);
      retryHeaders.set('Authorization', `Bearer ${refreshedToken}`);
      return requestBlob(
        path,
        {
          ...options,
          headers: retryHeaders,
        },
        true,
      );
    }
  }

  if (!response.ok) {
    const parsedBody = await parseResponseBody(response);
    const bodyRecord =
      typeof parsedBody === 'object' && parsedBody !== null
        ? (parsedBody as Record<string, unknown>)
        : null;

    const serverMessage =
      typeof bodyRecord?.detail === 'string' && bodyRecord.detail.trim()
        ? bodyRecord.detail.trim()
        : typeof bodyRecord?.message === 'string' && bodyRecord.message.trim()
          ? bodyRecord.message.trim()
          : typeof bodyRecord?.title === 'string' && bodyRecord.title.trim()
            ? bodyRecord.title.trim()
            : getDefaultErrorMessage(response.status);

    const apiError = new ApiError(
      serverMessage,
      response.status,
      mapStatusToCode(response.status),
      parsedBody,
    );

    if (response.status === 401 && !skipAuth) {
      registeredHandlers.onUnauthorized?.();
    } else if (response.status === 403) {
      registeredHandlers.onForbidden?.(apiError);
    }

    throw apiError;
  }

  const blob = await response.blob();
  const contentType = response.headers.get('content-type') ?? blob.type ?? 'application/pdf';
  const filename = extractFilenameFromContentDisposition(
    response.headers.get('content-disposition'),
  );

  return {
    blob,
    filename,
    contentType,
  };
}

export const apiClient = {
  get: <T>(path: string, options?: Omit<ApiRequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'GET' }),

  post: <T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'POST', body }),

  put: <T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'PUT', body }),

  patch: <T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'PATCH', body }),

  delete: <T>(path: string, options?: Omit<ApiRequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'DELETE' }),

  downloadBlob: (path: string, options?: Omit<ApiRequestOptions, 'method' | 'body'>) =>
    requestBlob(path, options),
};
