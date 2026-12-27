import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { buildLines, shouldIncludeSummary, summarySections } from "./export.helpers";
import type { ExportGenerator } from "./export.interface";

export const docxGenerator: ExportGenerator = {
  format: "docx",
  mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  extension: ".docx",
  async generate(data, options) {
    const children: Paragraph[] = [new Paragraph({ text: data.media.title, heading: HeadingLevel.TITLE })];

    if (shouldIncludeSummary(data, options)) {
      children.push(new Paragraph({ text: "Resumo da IA", heading: HeadingLevel.HEADING_1 }));
      for (const sec of summarySections(data.summary)) {
        children.push(new Paragraph({ text: sec.title, heading: HeadingLevel.HEADING_2 }));
        for (const b of sec.bullets) children.push(new Paragraph({ text: b, bullet: { level: 0 } }));
      }
      children.push(new Paragraph({ text: "Transcrição", heading: HeadingLevel.HEADING_1 }));
    }

    for (const line of buildLines(data, options)) {
      const runs: TextRun[] = [];
      if (line.timestamp) runs.push(new TextRun({ text: `[${line.timestamp}] `, color: "64748B", font: "Consolas" }));
      if (line.speaker) runs.push(new TextRun({ text: `${line.speaker}: `, bold: true }));
      runs.push(new TextRun({ text: line.text }));
      children.push(new Paragraph({ children: runs, spacing: { after: 120 } }));
    }

    const doc = new Document({
      creator: "Belov TranscriptionVid",
      title: data.media.title,
      sections: [{ children }],
    });
    return Packer.toBuffer(doc);
  },
};
