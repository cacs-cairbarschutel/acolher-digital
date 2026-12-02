import { formatBrDateTime } from './date';

export interface PdfKeyValueItem {
  label: string;
  value: string;
}

export interface PdfSessionBlock {
  heading: string;
  meta: string;
  body: string;
  extraLabel?: string;
  extraBody?: string;
}

export interface PdfDocumentSection {
  title: string;
  fields?: readonly PdfKeyValueItem[];
  paragraphs?: readonly string[];
  sessions?: readonly PdfSessionBlock[];
}

export interface PdfDocumentSpec {
  documentTitle: string;
  subtitle: string;
  headerSummary: readonly PdfKeyValueItem[];
  sections: readonly PdfDocumentSection[];
  confidentialNotice?: string;
}

// Paleta institucional CACS em RGB (alinhada ao DESIGN_v3.md: Navy 18,37,56 | Blue 20,94,143)
const RGB_NAVY = [18, 37, 56] as const;
const RGB_BLUE = [20, 94, 143] as const;
const RGB_TEXT = [30, 41, 59] as const;
const RGB_MUTED = [82, 98, 116] as const;
const RGB_BORDER = [216, 225, 234] as const;
const RGB_SOFT_BG = [244, 247, 250] as const;

async function renderPdfDocument(spec: PdfDocumentSpec) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  const bottomSafeY = pageHeight - 18;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomSafeY) {
      doc.addPage();
      y = 18;
    }
  };

  // Faixa superior institucional
  doc.setFillColor(...RGB_NAVY);
  doc.rect(0, 0, pageWidth, 12, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text('ACOLHERDIGITAL  •  COMPLEXO ASSISTENCIAL CAIRBAR SCHUTEL (CACS)', marginX, 7.8);

  // Título principal e data de emissão
  y = 22;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...RGB_NAVY);
  doc.text(spec.documentTitle, marginX, y);

  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...RGB_MUTED);
  doc.text(`${spec.subtitle}  •  Emitido em ${formatBrDateTime()}`, marginX, y);

  // Quadro resumo de cabeçalho
  if (spec.headerSummary.length > 0) {
    y += 5;
    const summaryLines: string[] = [];
    for (const item of spec.headerSummary) {
      const wrapped = doc.splitTextToSize(`${item.label}: ${item.value}`, contentWidth - 8);
      summaryLines.push(...wrapped);
    }
    const boxHeight = summaryLines.length * 4.8 + 6;
    ensureSpace(boxHeight + 4);

    doc.setFillColor(...RGB_SOFT_BG);
    doc.setDrawColor(...RGB_BORDER);
    doc.roundedRect(marginX, y, contentWidth, boxHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...RGB_TEXT);
    let innerY = y + 5.2;
    for (const line of summaryLines) {
      doc.text(line, marginX + 4, innerY);
      innerY += 4.8;
    }
    y += boxHeight + 6;
  } else {
    y += 8;
  }

  // Seções do documento
  for (const section of spec.sections) {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...RGB_BLUE);
    doc.text(section.title.toUpperCase(), marginX, y);
    y += 2;
    doc.setDrawColor(...RGB_BORDER);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 5.5;

    if (section.fields) {
      for (const field of section.fields) {
        const valueText = field.value || 'Não informado';
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        const labelLines = doc.splitTextToSize(field.label, contentWidth);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        const valueLines = doc.splitTextToSize(valueText, contentWidth);

        const blockHeight = labelLines.length * 4 + valueLines.length * 4.6 + 2.5;
        ensureSpace(blockHeight);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(...RGB_MUTED);
        doc.text(labelLines, marginX, y);
        y += labelLines.length * 4;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(...RGB_TEXT);
        doc.text(valueLines, marginX, y);
        y += valueLines.length * 4.6 + 2.5;
      }
    }

    if (section.paragraphs) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(...RGB_TEXT);
      for (const paragraph of section.paragraphs) {
        const lines = doc.splitTextToSize(paragraph, contentWidth);
        ensureSpace(lines.length * 4.8 + 2);
        doc.text(lines, marginX, y);
        y += lines.length * 4.8 + 2.5;
      }
    }

    if (section.sessions) {
      for (const session of section.sessions) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        const bodyLines = doc.splitTextToSize(session.body, contentWidth - 6);
        const extraLines = session.extraBody
          ? doc.splitTextToSize(`${session.extraLabel ?? 'Anamnese'}: ${session.extraBody}`, contentWidth - 6)
          : [];
        const boxHeight =
          12 + bodyLines.length * 4.6 + (extraLines.length > 0 ? extraLines.length * 4.4 + 3 : 0);

        ensureSpace(boxHeight + 4);

        doc.setFillColor(...RGB_SOFT_BG);
        doc.setDrawColor(...RGB_BORDER);
        doc.roundedRect(marginX, y, contentWidth, boxHeight, 2, 2, 'FD');

        let sy = y + 5.2;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...RGB_NAVY);
        doc.text(session.heading, marginX + 3, sy);

        sy += 4.4;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(...RGB_MUTED);
        doc.text(session.meta, marginX + 3, sy);

        sy += 4.8;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(...RGB_TEXT);
        doc.text(bodyLines, marginX + 3, sy);
        sy += bodyLines.length * 4.6;

        if (extraLines.length > 0) {
          sy += 2;
          doc.setFontSize(8.8);
          doc.setTextColor(...RGB_MUTED);
          doc.text(extraLines, marginX + 3, sy);
        }

        y += boxHeight + 3.5;
      }
    }

    y += 3;
  }

  // Rodapé institucional em todas as páginas
  const totalPages = doc.getNumberOfPages();
  const footerText =
    spec.confidentialNotice ??
    'Documento institucional — Uso restrito em conformidade com o CFP e a LGPD.';

  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...RGB_BORDER);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...RGB_MUTED);
    doc.text(footerText, marginX, pageHeight - 8.5);
    doc.text(`Página ${page} de ${totalPages}`, pageWidth - marginX, pageHeight - 8.5, {
      align: 'right',
    });
  }

  return doc;
}

/**
 * Gera os bytes de um PDF real (útil para testes automatizados e pré-visualização).
 */
export async function buildPdfArrayBuffer(spec: PdfDocumentSpec): Promise<ArrayBuffer> {
  const doc = await renderPdfDocument(spec);
  return doc.output('arraybuffer');
}

/**
 * Gera e dispara o download de um arquivo PDF (`.pdf`) real no navegador.
 */
export async function exportDocumentToPdf(
  spec: PdfDocumentSpec,
  filename: string,
): Promise<void> {
  const doc = await renderPdfDocument(spec);
  const safeFilename = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  doc.save(safeFilename);
}
