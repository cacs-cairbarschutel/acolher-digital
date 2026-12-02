import type { Row, SheetData } from 'write-excel-file/browser';

const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

export interface ExcelColumnSpec {
  header: string;
  width: number;
}

export interface ExcelTableExportSpec {
  sheetName: string;
  columns: readonly ExcelColumnSpec[];
  rows: ReadonlyArray<ReadonlyArray<string | number>>;
}

/**
 * Neutraliza valores textuais iniciados por caracteres de fórmula (=, +, -, @, \t, \r)
 * como defesa em profundidade contra Excel/DDE Formula Injection.
 */
export function sanitizeExcelCellValue(value: string | number): string | number {
  if (typeof value === 'number') {
    return value;
  }
  return FORMULA_PREFIX_PATTERN.test(value) ? `'${value}` : value;
}

function toSheetData(spec: ExcelTableExportSpec): SheetData {
  const headerRow: Row = spec.columns.map((col) => ({
    value: col.header,
    type: String,
    fontWeight: 'bold',
  }));

  const bodyRows: Row[] = spec.rows.map((row) =>
    row.map((cell) => {
      const safe = sanitizeExcelCellValue(cell);
      if (typeof safe === 'number') {
        return { value: safe, type: Number };
      }
      return { value: safe, type: String };
    }),
  );

  return [headerRow, ...bodyRows];
}

/**
 * Gera um Blob `.xlsx` real (OOXML) carregando `write-excel-file/browser` sob demanda.
 */
export async function buildExcelBlob(spec: ExcelTableExportSpec): Promise<Blob> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  return writeXlsxFile(toSheetData(spec), {
    sheet: spec.sheetName,
    columns: spec.columns.map((col) => ({ width: col.width })),
  }).toBlob();
}

/**
 * Gera e dispara o download de uma planilha Excel (`.xlsx`) real no navegador.
 */
export async function exportTableToExcel(
  spec: ExcelTableExportSpec,
  filename: string,
): Promise<void> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const safeFilename = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;

  await writeXlsxFile(toSheetData(spec), {
    sheet: spec.sheetName,
    columns: spec.columns.map((col) => ({ width: col.width })),
  }).toFile(safeFilename);
}
