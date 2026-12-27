import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import { buildLines, linePrefix, shouldIncludeSummary, summarySections } from "./export.helpers";
import type { ExportGenerator } from "./export.interface";

const PAGE = { width: 595.28, height: 841.89, margin: 50 }; // A4

/** Substitui caracteres que as fontes padrão (WinAnsi) não codificam, evitando falha na geração. */
export function toWinAnsiSafe(text: string, font: PDFFont): string {
  let out = "";
  for (const ch of text.replace(/\r?\n|\t/g, " ")) {
    try {
      font.encodeText(ch);
      out += ch;
    } catch {
      out += "?";
    }
  }
  return out;
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    // palavra maior que a linha: quebra por caracteres
    let rest = word;
    while (font.widthOfTextAtSize(rest, size) > maxWidth && rest.length > 1) {
      let cut = rest.length - 1;
      while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > maxWidth) cut--;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    current = rest;
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

export const pdfGenerator: ExportGenerator = {
  format: "pdf",
  mimeType: "application/pdf",
  extension: ".pdf",
  async generate(data, options) {
    const pdf = await PDFDocument.create();
    pdf.setTitle(data.media.title);
    pdf.setCreator("Belov TranscriptionVid");
    const regular = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const maxWidth = PAGE.width - PAGE.margin * 2;

    let page: PDFPage = pdf.addPage([PAGE.width, PAGE.height]);
    let y = PAGE.height - PAGE.margin;

    const write = (text: string, opts: { font?: PDFFont; size?: number; indent?: number; gapAfter?: number } = {}) => {
      const font = opts.font ?? regular;
      const size = opts.size ?? 10.5;
      const indent = opts.indent ?? 0;
      const lineHeight = size * 1.35;
      for (const line of wrap(toWinAnsiSafe(text, font), font, size, maxWidth - indent)) {
        if (y - lineHeight < PAGE.margin) {
          page = pdf.addPage([PAGE.width, PAGE.height]);
          y = PAGE.height - PAGE.margin;
        }
        page.drawText(line, { x: PAGE.margin + indent, y: y - size, size, font, color: rgb(0.06, 0.09, 0.16) });
        y -= lineHeight;
      }
      y -= opts.gapAfter ?? 0;
    };

    write(data.media.title, { font: bold, size: 18, gapAfter: 10 });

    if (shouldIncludeSummary(data, options)) {
      write("Resumo da IA", { font: bold, size: 14, gapAfter: 4 });
      for (const sec of summarySections(data.summary)) {
        write(sec.title, { font: bold, size: 11.5, gapAfter: 2 });
        for (const b of sec.bullets) write(`• ${b}`, { indent: 10 });
        y -= 6;
      }
      write("Transcrição", { font: bold, size: 14, gapAfter: 4 });
    }

    for (const line of buildLines(data, options)) {
      write(`${linePrefix(line)}${line.text}`, { gapAfter: 5 });
    }

    return Buffer.from(await pdf.save());
  },
};
