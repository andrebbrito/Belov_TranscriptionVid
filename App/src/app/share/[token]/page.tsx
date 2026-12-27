import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PublicTranscript } from "@/components/workspace/PublicTranscript";
import { loadPublicShare } from "@/controllers/share.controller";
import { formatDateTime, formatDuration } from "@/lib/time";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ token: string }> };

async function load(token: string) {
  try {
    return await loadPublicShare(token);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { token } = await params;
  const data = await load(token);
  return { title: data?.shared.dto.title ?? "Link indisponível", robots: { index: false, follow: false } };
}

/** Página pública somente leitura de uma transcrição compartilhada. */
export default async function SharePage({ params }: Params) {
  const { token } = await params;
  const data = await load(token);
  if (!data) notFound();
  const { dto } = data.shared;

  return (
    <div className="mx-auto max-w-7xl px-6 py-6 lg:px-8">
      <header className="mb-5 flex items-center gap-3">
        <Image src="/logobelov.png" alt="Belov" width={36} height={36} className="h-9 w-auto" />
        <div className="min-w-0">
          <h1 className="text-xl font-semibold break-words">{dto.title}</h1>
          <p className="text-sm text-slate-500">
            <span className="font-mono">{formatDuration(dto.durationSec)}</span> · {formatDateTime(dto.createdAt)} ·
            Somente leitura
          </p>
        </div>
      </header>
      <PublicTranscript media={dto} segments={data.segments} streamUrl={`/api/share/${token}/stream`} />
    </div>
  );
}
