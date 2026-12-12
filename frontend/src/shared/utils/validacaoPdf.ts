export const TAMANHO_MAXIMO_PDF_BYTES = 10 * 1024 * 1024; // 10 MB (RF-12 / API_CONTRACTS.md §8.2)

/**
 * Formata o tamanho de um arquivo em bytes para exibição legível (pt-BR).
 */
export function formatarTamanhoArquivoPdf(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2).replace('.', ',')} MB`;
}

/**
 * Valida um arquivo PDF no front-end antes do envio à API:
 * - Extensão `.pdf` e tipo MIME `application/pdf` (quando informado pelo navegador)
 * - Tamanho maior que 0 e menor ou igual a 10 MB (`RF-12` / `API_CONTRACTS.md` §1.3 e §8.2)
 * - Assinatura binária (Magic Bytes `%PDF-`) para impedir arquivos renomeados
 */
export async function validarArquivoPdf(arquivo: File): Promise<string | null> {
  const nomeMinusculo = arquivo.name.trim().toLowerCase();
  const extensaoValida = nomeMinusculo.endsWith('.pdf');
  const mimeValido = !arquivo.type || arquivo.type === 'application/pdf';

  if (!extensaoValida || !mimeValido) {
    return 'Envie exclusivamente arquivos no formato PDF (.pdf).';
  }

  if (arquivo.size <= 0) {
    return 'O arquivo selecionado está vazio. Escolha um documento PDF válido.';
  }

  if (arquivo.size > TAMANHO_MAXIMO_PDF_BYTES) {
    return 'O arquivo excede o limite máximo permitido de 10 MB. Compacte o PDF e tente novamente.';
  }

  if (typeof arquivo.slice === 'function') {
    try {
      const fatia = arquivo.slice(0, 5);
      const buffer =
        typeof fatia.arrayBuffer === 'function'
          ? await fatia.arrayBuffer()
          : await new Response(fatia).arrayBuffer();
      const assinatura = new TextDecoder('ascii').decode(new Uint8Array(buffer));
      if (assinatura !== '%PDF-') {
        return 'O arquivo selecionado não possui assinatura válida de documento PDF (%PDF-).';
      }
    } catch {
      return 'Não foi possível verificar a integridade do arquivo PDF selecionado.';
    }
  }

  return null;
}
