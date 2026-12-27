import { z } from "zod";

export const updateSegmentSchema = z
  .object({
    text: z.string().trim().min(1, "O texto do trecho não pode ficar vazio.").max(10_000).optional(),
    translatedText: z.string().trim().max(10_000).nullable().optional(),
  })
  .refine((v) => v.text !== undefined || v.translatedText !== undefined, "Informe ao menos um campo para atualizar.");

export const renameSpeakerSchema = z.object({
  speakerId: z.string().trim().min(1, "speakerId é obrigatório."),
  speakerLabel: z.string().trim().min(1, "Nome do falante é obrigatório.").max(80),
});

export const EXPORT_FORMATS = ["docx", "txt", "md", "pdf", "srt", "vtt", "xml", "fcpxml"] as const;
/** Formatos previstos na interface, mas ainda não implementados (retornam 400). */
export const PLANNED_EXPORT_FORMATS = ["xml", "fcpxml"] as const;

export const exportOptionsSchema = z.object({
  format: z.enum(EXPORT_FORMATS),
  includeTimestamps: z.boolean().default(true),
  includeSpeakers: z.boolean().default(true),
  includeSummary: z.boolean().default(false),
  useTranslation: z.boolean().default(false),
});

export type UpdateSegmentInput = z.infer<typeof updateSegmentSchema>;
export type RenameSpeakerInput = z.infer<typeof renameSpeakerSchema>;
export type ExportOptionsInput = z.infer<typeof exportOptionsSchema>;
export type ImplementedExportFormat = Exclude<ExportOptionsInput["format"], (typeof PLANNED_EXPORT_FORMATS)[number]>;
export type ExportOptions = Omit<ExportOptionsInput, "format"> & { format: ImplementedExportFormat };
