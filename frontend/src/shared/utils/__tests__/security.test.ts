import { describe, expect, it } from 'vitest';
import { escapeCsvCell } from '../download';
import { sanitizeExcelCellValue } from '../excelExport';
import { resolveSafeRedirectPath } from '../navigation';

describe('Utilitários de segurança (CSV Formula Injection & Open Redirect)', () => {
  it('neutraliza prefixos de fórmula (=, +, -, @, tab, cr) em células CSV e Excel', () => {
    expect(escapeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(escapeCsvCell('+1+1')).toBe('"\'+1+1"');
    expect(escapeCsvCell('-2+3')).toBe('"\'-2+3"');
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe('"\'@SUM(A1:A2)"');
    expect(escapeCsvCell('\t=1')).toBe('"\'\t=1"');
    expect(escapeCsvCell('Paciente Normal')).toBe('"Paciente Normal"');

    expect(sanitizeExcelCellValue('=HYPERLINK("http://x")')).toBe('\'=HYPERLINK("http://x")');
    expect(sanitizeExcelCellValue('+1+1')).toBe("'+1+1");
    expect(sanitizeExcelCellValue(12)).toBe(12);
    expect(sanitizeExcelCellValue('Paciente Normal')).toBe('Paciente Normal');
  });

  it('rejeita redirecionamentos externos, protocol-relative e rotas bloqueadas', () => {
    expect(resolveSafeRedirectPath('https://evil.example/steal')).toBe('/inicio');
    expect(resolveSafeRedirectPath('//evil.example/steal')).toBe('/inicio');
    expect(resolveSafeRedirectPath('/\\evil.example')).toBe('/inicio');
    expect(resolveSafeRedirectPath('/login')).toBe('/inicio');
    expect(resolveSafeRedirectPath('/403')).toBe('/inicio');
    expect(resolveSafeRedirectPath('/404')).toBe('/inicio');
    expect(resolveSafeRedirectPath(null)).toBe('/inicio');
  });

  it('permite rotas internas válidas após autenticação', () => {
    expect(resolveSafeRedirectPath('/pacientes')).toBe('/pacientes');
    expect(resolveSafeRedirectPath('/fila-triagem')).toBe('/fila-triagem');
  });
});
