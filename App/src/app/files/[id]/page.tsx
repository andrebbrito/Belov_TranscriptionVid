import { ArrowLeft, FileAudio } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/belov/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TagPill } from "@/components/ui/TagPill";
import { TranscriptionProgressCard } from "@/components/workspace/TranscriptionProgressCard";
import { Workspace } from "@/components/workspace/Workspace";
import { LANGUAGES } from "@/lib/constants";
import { formatDateTime } from "@/lib/time";
import { mediaFileModel } from "@/models/mediaFile.model";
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

/** Workspace local da transcrição: player sincronizado, edição, falantes, exportação e compartilhamento. */
export default async function FileDetailPage({ params, searchParams }: Params) {
  const { id } = await params;
  const t = Number((await searchParams)?.t);
  const initialSeekMs = Number.isFinite(t) && t > 0 ? Math.floor(t) : undefined;
  const [media, internal] = await Promise.all([mediaFileModel.findById(id), mediaFileModel.findInternalById(id)]);
  if (!media || !internal) notFound();

  const completed = media.status === "COMPLETED";
  const segments = completed ? await transcriptSegmentModel.listByMedia(id) : [];

  const subtitulo = `${media.durationLabel} · ${media.collection?.name ?? "Sem coleção"} · Idioma: ${languageLabel(media.detectedLanguage ?? media.language)} · ${formatDateTime(media.createdAt)}`;

  return (
    <div>
      <Link href="/files" className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted hover:text-main">
        <ArrowLeft size={14} /> Todos os arquivos
      </Link>

      <PageHeader
        icone={<FileAudio />}
        titulo={media.title}
        subtitulo={subtitulo}
        acoes={<StatusBadge status={media.status} />}
      />

      {media.tags.length > 0 && (
        <div className="-mt-3 mb-5 flex flex-wrap gap-2">
          {media.tags.map((tag) => (
            <TagPill key={tag.id} tag={tag} />
          ))}
        </div>
      )}

      {completed ? (
        <Workspace
          media={media}
          hasMediaFile={!!internal.storagePath}
          initialSegments={segments}
          initialSeekMs={initialSeekMs}
        />
      ) : (
        <TranscriptionProgressCard
          mediaId={media.id}
          initialStatus={media.status}
          initialProgress={media.progress}
          initialError={media.errorMessage}
          language={media.language}
          translateTo={null}
          diarization={media.diarization}
        />
      )}
    </div>
  );
}
