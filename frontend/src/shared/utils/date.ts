/**
 * Funções puras de formatação e cálculo de datas no padrão pt-BR (DD/MM/AAAA).
 */

export function parseBrDate(dateStr: string): Date | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dateStr.trim());
  if (!match) return null;

  const day = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const year = Number.parseInt(match[3], 10);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export function getDaysWaiting(dateStr: string, referenceDate: Date = new Date()): number {
  const parsed = parseBrDate(dateStr);
  if (!parsed) return 0;

  const startRef = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const diffMs = startRef.getTime() - parsed.getTime();
  return Math.max(0, Math.floor(diffMs / 86_400_000));
}

export function formatWaitLabel(daysWaiting: number): string {
  if (daysWaiting <= 0) return 'Inscrito hoje';
  if (daysWaiting === 1) return 'Há 1 dia';
  return `Há ${daysWaiting} dias`;
}

export function formatBrDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatBrDateTime(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${formatBrDate(date)} às ${hours}:${minutes}`;
}

export function calculateAgeFromBirthDate(
  birthDateStr: string,
  referenceDate: Date = new Date(),
): number | null {
  const birthDate = parseBrDate(birthDateStr);
  if (!birthDate) return null;

  let age = referenceDate.getFullYear() - birthDate.getFullYear();
  const monthDiff = referenceDate.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < birthDate.getDate())) {
    age -= 1;
  }

  return age >= 0 && age <= 120 ? age : null;
}

export function formatBirthDateMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length > 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  }
  if (digits.length > 2) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

/**
 * Converte data civil brasileira `DD/MM/AAAA` para ISO civil `YYYY-MM-DD` sem deslocamento de fuso.
 */
export function formatBrDateToIso(dateStr: string): string | null {
  const parsed = parseBrDate(dateStr);
  if (!parsed) return null;
  const year = String(parsed.getFullYear()).padStart(4, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const day = String(parsed.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
