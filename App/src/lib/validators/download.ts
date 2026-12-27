import { z } from "zod";

export const listDownloadsQuerySchema = z.object({
  includeExpired: z
    .enum(["true", "false", "1", "0"])
    .optional()
    .transform((v) => v === "true" || v === "1"),
});

export const VIDEO_QUALITIES = ["360p", "480p", "720p", "1080p", "1440p", "2160p"] as const;
export const DOWNLOAD_FORMATS = ["MP4", "MP3"] as const;

export const analyzeUrlSchema = z.object({
  url: z.string().trim().url("URL inválida."),
});

export const createDownloadSchema = z
  .object({
    url: z.string().trim().url("URL inválida."),
    format: z.enum(DOWNLOAD_FORMATS),
    quality: z.enum([...VIDEO_QUALITIES, "audio"]),
  })
  .refine((v) => (v.format === "MP3" ? v.quality === "audio" : v.quality !== "audio"), {
    message: "Qualidade incompatível com o formato (MP3 usa 'audio'; MP4 usa 360p a 2160p).",
    path: ["quality"],
  });

export type CreateDownloadInput = z.infer<typeof createDownloadSchema>;
