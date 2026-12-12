import { formatPhoneMask } from '../../../shared/utils/document';
import type { ContactPerson } from '../types/paciente';

export interface ContatoEmergenciaDesmembrado {
  nomeParentesco: string;
  telefone: string;
}

/**
 * Formata o contato de emergência desmembrado para o campo único `contatoEmergencia`
 * esperado pelo contrato atual da API (`POST /api/v1/publico/inscricoes/pacientes`).
 * Formato canônico: "Nome e Parentesco - (XX) XXXXX-XXXX".
 */
export function formatarContatoEmergencia(nomeParentesco: string, telefone: string): string {
  const identificacao = nomeParentesco.trim();
  const fone = telefone.trim();
  if (identificacao && fone) {
    return `${identificacao} - ${fone}`;
  }
  return identificacao || fone;
}

/**
 * Extrai `nomeParentesco` e `telefone` a partir de um objeto `ContactPerson` ou da
 * string concatenada vinda do back-end (parsing reverso seguro para edição/visualização).
 */
export function extrairContatoEmergencia(
  valor: ContactPerson | string | null | undefined,
): ContatoEmergenciaDesmembrado {
  if (!valor) {
    return { nomeParentesco: '', telefone: '' };
  }

  if (typeof valor !== 'string') {
    const nome = valor.nome.trim();
    const vinculo = valor.vinculo.trim();
    const nomeParentesco = nome && vinculo ? `${nome} — ${vinculo}` : nome || vinculo;
    return {
      nomeParentesco,
      telefone: valor.telefone.trim(),
    };
  }

  const texto = valor.trim();
  if (!texto) {
    return { nomeParentesco: '', telefone: '' };
  }

  // Separa quando houver separador seguido de telefone ao final: "Maria Silva — Mãe - (16) 99888-7766"
  const correspondenciaSeparada = texto.match(/^(.*?)\s*[-–—]\s*(\(?\d[\d\s()-]{7,})$/);
  if (correspondenciaSeparada) {
    const [, parteIdentificacao, parteTelefone] = correspondenciaSeparada;
    return {
      nomeParentesco: parteIdentificacao.trim(),
      telefone: formatPhoneMask(parteTelefone.trim()),
    };
  }

  // Fallback: detecta telefone isolado no final sem separador explícito
  const correspondenciaTelefoneFinal = texto.match(/^(.*?)\s+(\(?\d{2}\)?\s*\d{4,5}-?\d{4})$/);
  if (correspondenciaTelefoneFinal) {
    const [, parteIdentificacao, parteTelefone] = correspondenciaTelefoneFinal;
    return {
      nomeParentesco: parteIdentificacao.trim(),
      telefone: formatPhoneMask(parteTelefone.trim()),
    };
  }

  return { nomeParentesco: texto, telefone: '' };
}

/**
 * Converte os dois campos obrigatórios do formulário para a estrutura `ContactPerson`
 * usada pela ficha cadastral e exportação PDF de pacientes.
 */
export function converterContatoEmergenciaParaPessoa(
  nomeParentesco: string,
  telefone: string,
): ContactPerson {
  const texto = nomeParentesco.trim();
  const fone = telefone.trim();

  // Ex.: "Maria Silva (Mãe)"
  const comParenteses = texto.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (comParenteses) {
    return {
      nome: comParenteses[1].trim(),
      vinculo: comParenteses[2].trim(),
      telefone: fone,
    };
  }

  // Ex.: "Maria Silva — Mãe" ou "Maria Silva - Mãe"
  const comTraco = texto.match(/^(.*?)\s*[—–-]\s*(.+)$/);
  if (comTraco) {
    return {
      nome: comTraco[1].trim(),
      vinculo: comTraco[2].trim(),
      telefone: fone,
    };
  }

  return {
    nome: texto,
    vinculo: '',
    telefone: fone,
  };
}
