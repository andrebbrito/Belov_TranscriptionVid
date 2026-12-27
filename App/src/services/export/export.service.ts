import { AppError } from "@/lib/http";
import { sanitizeFilename } from "@/lib/storage";
import { PLANNED_EXPORT_FORMATS, type ExportOptions, type ExportOptionsInput } from "@/lib/validators/transcript";
import { docxGenerator } from "./docx.generator";
import type { ExportData, ExportGenerator } from "./export.interface";
import { pdfGenerator } from "./pdf.generator";
import { mdGenerator, srtGenerator, txtGenerator, vttGenerator } from "./text.generators";

const GENERATORS: Record<ExportOptions["format"], ExportGenerator> = {
  docx: docxGenerator,
  txt: txtGenerator,
  md: mdGenerator,
  pdf: pdfGenerator,
  srt: srtGenerator,
  vtt: vttGenerator,
};

/** Garante que o formato está implementado (xml/fcpxml são previstos e retornam 400). */
export function assertImplementedFormat(options: ExportOptionsInput): ExportOptions {
  if ((PLANNED_EXPORT_FORMATS as readonly string[]).includes(options.format)) {
    throw new AppError("VALIDATION_ERROR", `Exportação em .${options.format} ainda não está disponível.`);
  }
  return options as ExportOptions;
}

export const exportService = {
  async export(data: ExportData, options: ExportOptions): Promise<{ buffer: Buffer; mimeType: string; fileName: string }> {
    const generator = GENERATORS[options.format];
    const buffer = await generator.generate(data, options);
    const stem = sanitizeFilename(data.media.title || "transcricao").replace(/\.[^.]*$/, "") || "transcricao";
    return { buffer, mimeType: generator.mimeType, fileName: `${stem}${generator.extension}` };
  },
};
