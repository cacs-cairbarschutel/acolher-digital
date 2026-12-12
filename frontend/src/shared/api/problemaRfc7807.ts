export interface ProblemaRfc7807Generico {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  code?: string;
  errors?: unknown;
  erros?: unknown;
  errosCampos?: unknown;
  violacoes?: unknown;
}

const MENSAGENS_GENERICAS_SERVIDOR = new Set([
  'unauthorized',
  'locked',
  'bad request',
  'forbidden',
  'too many requests',
  'service unavailable',
  'internal server error',
]);

export function extrairProblemaRfc7807(detalhes: unknown): ProblemaRfc7807Generico | null {
  if (typeof detalhes !== 'object' || detalhes === null || Array.isArray(detalhes)) {
    return null;
  }
  return detalhes as ProblemaRfc7807Generico;
}

export function extrairDetalheLegivelRfc7807(
  problema: ProblemaRfc7807Generico | null,
): string | null {
  const detalhe = typeof problema?.detail === 'string' ? problema.detail.trim() : '';
  if (!detalhe) {
    return null;
  }
  if (MENSAGENS_GENERICAS_SERVIDOR.has(detalhe.toLowerCase())) {
    return null;
  }
  return detalhe;
}

/**
 * Extrai violações por campo de um payload RFC 7807 (`errors`, `erros` ou `violacoes`),
 * aceitando tanto arrays de objetos `{ campo/field, mensagem/message }` quanto mapas chave-valor.
 */
export function extrairViolacoesRfc7807<TCampo extends string>(
  detalhes: unknown,
  normalizarCampo: (campoBruto: string) => TCampo | null,
): Partial<Record<TCampo, string>> {
  const problema = extrairProblemaRfc7807(detalhes);
  const errosCampo: Partial<Record<TCampo, string>> = {};
  if (!problema) {
    return errosCampo;
  }

  const origens = [problema.errors, problema.erros, problema.errosCampos, problema.violacoes];

  for (const origem of origens) {
    if (!origem) continue;

    if (Array.isArray(origem)) {
      for (const item of origem) {
        if (typeof item !== 'object' || item === null) continue;
        const reg = item as Record<string, unknown>;
        const nomeCampo = typeof reg.campo === 'string' ? reg.campo : reg.field;
        const mensagem = typeof reg.mensagem === 'string' ? reg.mensagem : reg.message;
        if (typeof nomeCampo !== 'string' || typeof mensagem !== 'string' || !mensagem.trim()) {
          continue;
        }
        const mapeado = normalizarCampo(nomeCampo);
        if (mapeado && !errosCampo[mapeado]) {
          errosCampo[mapeado] = mensagem.trim();
        }
      }
      continue;
    }

    if (typeof origem === 'object') {
      for (const [chave, valor] of Object.entries(origem as Record<string, unknown>)) {
        if (typeof valor !== 'string' || !valor.trim()) continue;
        const mapeado = normalizarCampo(chave);
        if (mapeado && !errosCampo[mapeado]) {
          errosCampo[mapeado] = valor.trim();
        }
      }
    }
  }

  return errosCampo;
}
