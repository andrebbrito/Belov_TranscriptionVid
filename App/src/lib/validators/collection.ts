import { z } from "zod";

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Cor deve estar no formato #RRGGBB.");

export const createCollectionSchema = z.object({
  name: z.string().trim().min(1, "Nome é obrigatório.").max(60, "Nome deve ter no máximo 60 caracteres."),
  color: hexColor.nullish(),
});

export const updateCollectionSchema = createCollectionSchema
  .partial()
  .refine((v) => v.name !== undefined || v.color !== undefined, "Informe ao menos um campo para atualizar.");

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;
export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;
