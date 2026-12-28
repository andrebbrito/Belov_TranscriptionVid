import type { DownloadStatus, MediaSourceType, MediaStatus } from "@/lib/constants";

export type TagDTO = { id: string; name: string; color: string | null };

export type CollectionDTO = {
  id: string;
  name: string;
  color: string | null;
  isDefault: boolean;
  mediaCount: number;
  updatedAt: string;
};

export type MediaFileDTO = {
  id: string;
  title: string;
  originalName: string | null;
  sourceType: MediaSourceType;
  sourceUrl: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
  durationSec: number | null;
  durationLabel: string;
  status: MediaStatus;
  progress: number;
  errorMessage: string | null;
  language: string;
  detectedLanguage: string | null;
  translateTo: string | null;
  diarization: boolean;
  provider: string | null;
  isShared: boolean;
  collection: { id: string; name: string } | null;
  tags: TagDTO[];
  transcribedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PipelineStepStatus = "pending" | "active" | "done" | "error";

export type PipelineStepDTO = {
  id: string;
  label: string;
  status: PipelineStepStatus;
  detail?: string;
};

export type MediaStatusDTO = {
  id: string;
  status: MediaStatus;
  progress: number;
  errorMessage: string | null;
  stage?: string | null;
  steps?: PipelineStepDTO[];
  logs?: string[];
};

export type TranscriptSegmentDTO = {
  id: string;
  index: number;
  startMs: number;
  endMs: number;
  speakerId: string | null;
  speakerLabel: string | null;
  text: string;
  translatedText: string | null;
  editedAt: string | null;
};

export type DownloadJobDTO = {
  id: string;
  url: string;
  platform: string;
  title: string | null;
  thumbnailUrl: string | null;
  durationSec: number | null;
  format: string;
  quality: string;
  status: DownloadStatus;
  progress: number;
  fileSizeBytes: number | null;
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
  expiresAt: string;
  expiresInHours: number;
  downloadUrl: string | null;
};

export type Paginated<T> = { items: T[]; total: number; page: number; pageSize: number };

export type DashboardDTO = {
  recentCollections: CollectionDTO[];
  recentMedia: MediaFileDTO[];
  tags: TagDTO[];
  recentDownloads: DownloadJobDTO[];
};

export type ApiSuccess<T> = { data: T };
export type ApiFailure = { error: { code: string; message: string; details?: unknown } };

/** Dados públicos de uma mídia compartilhada (sem IDs internos, coleção, tags ou caminhos). */
export type PublicMediaDTO = {
  title: string;
  durationSec: number | null;
  mimeType: string | null;
  language: string;
  createdAt: string;
};

export type ShareDTO = { shareToken: string; shareUrl: string };

export const SUMMARY_STYLES = ["SIMPLE", "BY_SPEAKER", "BY_FILE_TYPE"] as const;
export type SummaryStyle = (typeof SUMMARY_STYLES)[number];

export type SummaryContent = {
  topics: string[];
  keyPoints: string[];
  nextSteps: string[];
  sections?: { title: string; bullets: string[] }[];
};

export type SummaryDTO = {
  id: string;
  style: SummaryStyle;
  content: SummaryContent;
  provider: string;
  model: string | null;
  updatedAt: string;
};

export type ChatMessageDTO = {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  isPinned: boolean;
  pinnedSegmentId: string | null;
  replyToId: string | null;
  createdAt: string;
};
