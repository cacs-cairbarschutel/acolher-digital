/**
 * Configurações de ambiente centralizadas (Vite).
 * Nunca expor credenciais, segredos ou tokens em variáveis públicas `VITE_*`.
 */

function normalizeApiBaseUrl(rawValue: string | undefined): string {
  if (!rawValue) return '';
  const trimmed = rawValue.trim().replace(/\/+$/, '');
  if (!trimmed) return '';

  // Permite caminho relativo (proxy reverso) ou URL explícita http(s)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    // URL malformada é descartada com segurança
  }

  return '';
}

const apiBaseUrl = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL as string | undefined);

export const env = {
  apiBaseUrl,
  isSecureApiTransport: apiBaseUrl.startsWith('https://') || apiBaseUrl.startsWith('/'),
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
} as const;
