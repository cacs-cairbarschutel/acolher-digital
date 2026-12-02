const BLOCKED_REDIRECT_PATHS = new Set(['/login', '/403', '/404']);

/**
 * Valida caminhos de redirecionamento pós-login prevenindo Open Redirect
 * (rejeita URLs absolutas, protocol-relative `//`, backslashes e rotas de erro/login).
 */
export function resolveSafeRedirectPath(rawPath: unknown, fallback: string = '/inicio'): string {
  if (typeof rawPath !== 'string') {
    return fallback;
  }

  const trimmed = rawPath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }

  const pathnameOnly = trimmed.split(/[?#]/)[0] ?? '';
  if (BLOCKED_REDIRECT_PATHS.has(pathnameOnly)) {
    return fallback;
  }

  return trimmed;
}
