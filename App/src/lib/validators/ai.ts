import { z } from "zod";
import { SUMMARY_STYLES } from "@/lib/dto";

export const generateSummarySchema = z.object({
  style: z.enum(SUMMARY_STYLES).default("SIMPLE"),
});

export const askQuestionSchema = z.object({
  question: z.string().trim().min(1, "Digite uma pergunta.").max(2000, "Pergunta muito longa (máx. 2000 caracteres)."),
});

export const pinMessageSchema = z.object({
  isPinned: z.boolean(),
  pinnedSegmentId: z.string().trim().min(1).nullish(),
});

export const libraryAskSchema = z.object({
  question: z.string().trim().min(1, "Digite uma pergunta.").max(2000),
  collectionId: z.string().trim().min(1).nullish(),
});
