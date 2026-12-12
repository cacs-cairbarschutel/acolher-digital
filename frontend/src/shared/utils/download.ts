const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

/**
 * Escapa uma célula CSV (RFC 4180) e neutraliza CSV/DDE Formula Injection
 * prefixando valores iniciados por `=`, `+`, `-`, `@`, `\t` ou `\r` com `'`.
 */
export function escapeCsvCell(value: string | number): string {
  const raw = String(value);
  const safe = FORMULA_PREFIX_PATTERN.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function downloadBlobFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
