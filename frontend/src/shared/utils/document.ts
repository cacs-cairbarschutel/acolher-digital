/**
 * Funções puras de formatação de documentos e telefone (pt-BR).
 * Mantém compatibilidade com colagem e tecnologias assistivas (DESIGN_v3.md Seção 8.3).
 */

export function formatCpfMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length > 9) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
  }
  if (digits.length > 6) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  }
  if (digits.length > 3) {
    return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  }
  return digits;
}

export function formatPhoneMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length > 6) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length > 2) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  }
  return digits;
}

export function formatCepMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length > 5) {
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  }
  return digits;
}

export function isValidCpfLength(cpf: string): boolean {
  return cpf.replace(/\D/g, '').length === 11;
}

/**
 * Valida o CPF utilizando o algoritmo oficial de dígitos verificadores (Módulo 11),
 * rejeitando sequências repetidas (ex.: 000.000.000-00, 111.111.111-11).
 */
export function isValidCpfDigits(cpf: string): boolean {
  const digits = cpf.replace(/\D/g, '');
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  let somaPrimeiro = 0;
  for (let i = 0; i < 9; i += 1) {
    somaPrimeiro += Number(digits[i]) * (10 - i);
  }
  let dv1 = (somaPrimeiro * 10) % 11;
  if (dv1 === 10) dv1 = 0;
  if (dv1 !== Number(digits[9])) return false;

  let somaSegundo = 0;
  for (let i = 0; i < 10; i += 1) {
    somaSegundo += Number(digits[i]) * (11 - i);
  }
  let dv2 = (somaSegundo * 10) % 11;
  if (dv2 === 10) dv2 = 0;
  return dv2 === Number(digits[10]);
}

export function isValidCepLength(cep: string): boolean {
  return cep.replace(/\D/g, '').length === 8;
}

export function isValidPhoneLength(phone: string): boolean {
  const len = phone.replace(/\D/g, '').length;
  return len === 10 || len === 11;
}

const VALID_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email: string): boolean {
  return VALID_EMAIL_PATTERN.test(email.trim());
}
