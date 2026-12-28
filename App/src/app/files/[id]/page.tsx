import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TagPill } from "@/components/ui/TagPill";
import { ChatPanel } from "@/components/workspace/ChatPanel";
import { SummaryPanel } from "@/components/workspace/SummaryPanel";
import { TranscriptionProgressCard } from "@/components/workspace/TranscriptionProgressCard";
import { Workspace } from "@/components/workspace/Workspace";
import { LANGUAGES } from "@/lib/constants";
import { formatDateTime } from "@/lib/time";
import { chatMessageModel } from "@/models/chatMessage.model";
import { mediaFileModel } from "@/models/mediaFile.model";
import { summaryModel } from "@/models/summary.model";
import { transcriptSegmentModel } from "@/models/transcriptSegment.model";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }>; searchParams?: Promise<{ t?: string }> };

const languageLabel = (code: string | null) =>
  !code ? "Nenhum" : code === "auto" ? "Automático" : (LANGUAGES.find((l) => l.code === code)?.label ?? code);

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const media = await mediaFileModel.findById(id);
  return { title: media?.title ?? "Arquivo" };
}

/** Workspace da transcrição (Fase 3): player sincronizado, edição, exportação e compartilhamento. */
export default async function FileDetailPage({ params, searchParams }: Params) {
  const { id } = await params;
  const t = Number((await searchParams)?.t);
  const initialSeekMs = Number.isFinite(t) && t > 0 ? Math.floor(t) : undefined;
  const [media, internal] = await Promise.all([mediaFileModel.findById(id), mediaFileModel.findInternalById(id)]);
  if (!media || !internal) notFound();

  const completed = media.status === "COMPLETED";
  const [segments, summaries, messages] = completed
    ? await Promise.all([
        transcriptSegmentModel.listByMedia(id),
        summaryModel.listByMedia(id),
        chatMessageModel.listByMedia(id),
      ])
    : [[], [], []];
  return (
    <div className="mx-auto max-w-7xl px-6 py-6 lg:px-8">
      <Link href="/files" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft size={14} /> Todos os arquivos
      </Link>

      <header className="mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="min-w-0 text-2xl font-semibold break-words">{media.title}</h1>
          <StatusBadge status={media.status} />
        </div>
        <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-slate-500">
          <span className="font-mono">{media.durationLabel}</span>
          <span>{media.collection?.name ?? "Sem coleção"}</span>
          <span>Idioma: {languageLabel(media.detectedLanguage ?? media.language)}</span>
          {media.translateTo && <span>Tradução: {languageLabel(media.translateTo)}</span>}
          <span>{formatDateTime(media.createdAt)}</span>
        </p>
        {media.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {media.tags.map((t) => (
              <TagPill key={t.id} tag={t} />
            ))}
          </div>
        )}
      </header>

      {completed ? (
        <Workspace
          media={media}
          hasMediaFile={!!internal.storagePath}
          initialSegments={segments}
          hasSummary={summaries.length > 0}
          initialSeekMs={initialSeekMs}
          side={<SummaryPanel initialSummaries={summaries} />}
          bottom={<ChatPanel initialMessages={messages} />}
        />
      ) : (
        <TranscriptionProgressCard
          mediaId={media.id}
          initialStatus={media.status}
          initialProgress={media.progress}
          initialError={media.errorMessage}
          language={media.language}
          translateTo={media.translateTo}
          diarization={media.diarization}
        />
      )}
    </div>
  );
}
