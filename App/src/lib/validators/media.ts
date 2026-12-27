import { z } from "zod";
import { MEDIA_SOURCE_TYPES, MEDIA_STATUSES } from "@/lib/constants";

const id = z.string().trim().min(1);
const languageCode = z
  .string()
  .trim()
  .regex(/^[a-z]{2}$/, "Idioma deve ser um código ISO 639-1 (ex.: pt).");

export const createMediaSchema = z
  .object({
    title: z.string().trim().min(1, "Título é obrigatório.").max(200),
    collectionId: id.nullish(),
    tagIds: z.array(id).max(20).default([]),
    sourceType: z.enum(MEDIA_SOURCE_TYPES).default("UPLOAD"),
    sourceUrl: z.string().trim().url("URL inválida.").nullish(),
    originalName: z.string().trim().max(255).nullish(),
    language: z.union([z.literal("auto"), languageCode]).default("auto"),
    translateTo: languageCode.nullish(),
    diarization: z.boolean().default(true),
  })
  .refine((v) => v.sourceType !== "URL" || !!v.sourceUrl, {
    message: "sourceUrl é obrigatório quando sourceType = URL.",
    path: ["sourceUrl"],
  });

export const updateMediaSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    collectionId: id.nullable().optional(),
    tagIds: z.array(id).max(20).optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), "Informe ao menos um campo para atualizar.");

export const listMediaQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  collectionId: id.optional(),
  tagIds: z
    .string()
    .optional()
    .transform((v) =>
      v
        ? v
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined,
    ),
  status: z.enum(MEDIA_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const transcriptionSettingsSchema = z.object({
  language: z.union([z.literal("auto"), languageCode]).default("auto"),
  translateTo: languageCode.nullish().transform((v) => v ?? null),
  diarization: z.boolean().default(true),
  collectionId: id.nullish().transform((v) => v ?? null),
  tagIds: z.array(id).max(20).default([]),
  title: z.string().trim().min(1).max(200).optional(),
  sourceType: z.enum(MEDIA_SOURCE_TYPES).optional(),
});

export const fromUrlSchema = z.object({
  url: z.string().trim().url("URL inválida."),
  settings: transcriptionSettingsSchema.default({
    language: "auto",
    translateTo: null,
    diarization: true,
    collectionId: null,
    tagIds: [],
  }),
});

export const transcribeMediaSchema = transcriptionSettingsSchema;

export type CreateMediaInput = z.infer<typeof createMediaSchema>;
export type UpdateMediaInput = z.infer<typeof updateMediaSchema>;
export type ListMediaQuery = z.infer<typeof listMediaQuerySchema>;
export type TranscriptionSettingsInput = z.infer<typeof transcriptionSettingsSchema>;
export type FromUrlInput = z.infer<typeof fromUrlSchema>;
