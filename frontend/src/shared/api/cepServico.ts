import { BRAZIL_UF_OPTIONS } from '../../config/cadastros';

export interface EnderecoConsultaCep {
  cep: string;
  rua: string;
  bairro: string;
  cidade: string;
  estado: string;
}

export type ResultadoConsultaCep =
  | {
      encontrado: true;
      endereco: EnderecoConsultaCep;
    }
  | {
      encontrado: false;
      motivo: 'NAO_ENCONTRADO' | 'INDISPONIVEL';
    };

const UFS_VALIDAS = new Set<string>(BRAZIL_UF_OPTIONS.map((opcao) => opcao.value));
const TIMEOUT_CONSULTA_CEP_MS = 5000;

function limparTexto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : '';
}

function normalizarUf(ufBruta: unknown): string {
  const uf = limparTexto(ufBruta).toUpperCase();
  return UFS_VALIDAS.has(uf) ? uf : '';
}

function criarControladorComTimeout(signalExterno?: AbortSignal): {
  signal: AbortSignal;
  limpar: () => void;
} {
  const controlador = new AbortController();
  const temporizador = globalThis.setTimeout(() => {
    controlador.abort();
  }, TIMEOUT_CONSULTA_CEP_MS);

  const aoAbortarExterno = () => controlador.abort();
  if (signalExterno) {
    if (signalExterno.aborted) {
      controlador.abort();
    } else {
      signalExterno.addEventListener('abort', aoAbortarExterno, { once: true });
    }
  }

  return {
    signal: controlador.signal,
    limpar: () => {
      globalThis.clearTimeout(temporizador);
      signalExterno?.removeEventListener('abort', aoAbortarExterno);
    },
  };
}

async function consultarViaCep(
  cepDigitos: string,
  signalExterno?: AbortSignal,
): Promise<ResultadoConsultaCep | null> {
  const { signal, limpar } = criarControladorComTimeout(signalExterno);
  try {
    const resposta = await fetch(`https://viacep.com.br/ws/${cepDigitos}/json/`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
    if (!resposta.ok) {
      return null;
    }
    const dados = (await resposta.json()) as Record<string, unknown>;
    if (dados.erro === true || dados.erro === 'true') {
      return { encontrado: false, motivo: 'NAO_ENCONTRADO' };
    }
    return {
      encontrado: true,
      endereco: {
        cep: `${cepDigitos.slice(0, 5)}-${cepDigitos.slice(5)}`,
        rua: limparTexto(dados.logradouro),
        bairro: limparTexto(dados.bairro),
        cidade: limparTexto(dados.localidade),
        estado: normalizarUf(dados.uf),
      },
    };
  } catch {
    return null;
  } finally {
    limpar();
  }
}

async function consultarBrasilApi(
  cepDigitos: string,
  signalExterno?: AbortSignal,
): Promise<ResultadoConsultaCep> {
  const { signal, limpar } = criarControladorComTimeout(signalExterno);
  try {
    const resposta = await fetch(`https://brasilapi.com.br/api/cep/v1/${cepDigitos}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
    if (resposta.status === 404) {
      return { encontrado: false, motivo: 'NAO_ENCONTRADO' };
    }
    if (!resposta.ok) {
      return { encontrado: false, motivo: 'INDISPONIVEL' };
    }
    const dados = (await resposta.json()) as Record<string, unknown>;
    return {
      encontrado: true,
      endereco: {
        cep: `${cepDigitos.slice(0, 5)}-${cepDigitos.slice(5)}`,
        rua: limparTexto(dados.street),
        bairro: limparTexto(dados.neighborhood),
        cidade: limparTexto(dados.city),
        estado: normalizarUf(dados.state),
      },
    };
  } catch {
    return { encontrado: false, motivo: 'INDISPONIVEL' };
  } finally {
    limpar();
  }
}

/**
 * Consulta endereço brasileiro a partir de um CEP de 8 dígitos.
 * Utiliza ViaCEP como fonte primária com fallback automático para BrasilAPI.
 * Nunca lança erro bloqueante: devolve `NAO_ENCONTRADO` ou `INDISPONIVEL` para
 * permitir o preenchimento manual completo pelo usuário.
 */
export async function consultarEnderecoPorCep(
  cepBruto: string,
  signal?: AbortSignal,
): Promise<ResultadoConsultaCep> {
  const cepDigitos = cepBruto.replace(/\D/g, '');
  if (cepDigitos.length !== 8) {
    return { encontrado: false, motivo: 'NAO_ENCONTRADO' };
  }

  const resultadoViaCep = await consultarViaCep(cepDigitos, signal);
  if (resultadoViaCep) {
    return resultadoViaCep;
  }

  if (signal?.aborted) {
    return { encontrado: false, motivo: 'INDISPONIVEL' };
  }

  return consultarBrasilApi(cepDigitos, signal);
}
