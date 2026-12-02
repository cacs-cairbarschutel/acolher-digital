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

export function isValidCpfLength(cpf: string): boolean {
  return cpf.replace(/\D/g, '').length === 11;
}

export function isValidPhoneLength(phone: string): boolean {
  const len = phone.replace(/\D/g, '').length;
  return len === 10 || len === 11;
}
