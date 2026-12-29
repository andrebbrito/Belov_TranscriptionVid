"use client";

import { LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { PageHeader, SectionTitle } from "@/components/belov/PageHeader";
import { CollectionsGrid } from "@/components/dashboard/CollectionsGrid";
import { FilesBrowser } from "@/components/dashboard/FilesBrowser";
import { MediaIngest, type IngestTab } from "@/components/dashboard/MediaIngest";
import { TranscriptionSettingsModal, type PendingSource } from "@/components/media/TranscriptionSettingsModal";
import type { CollectionDTO, DashboardDTO } from "@/lib/dto";

type Props = DashboardDTO & { allCollections: CollectionDTO[] };

function Section({ title, action, children, id }: { title: string; action?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-6">
      <SectionTitle acoes={action}>{title}</SectionTitle>
      {children}
    </section>
  );
}

export function DashboardView({ recentCollections, recentMedia, tags, allCollections }: Props) {
  const router = useRouter();
  const [ingestTab, setIngestTab] = useState<IngestTab>("upload");
  const [pending, setPending] = useState<PendingSource | null>(null);
  const [createCollectionOpen, setCreateCollectionOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <div className="space-y-8">
      <PageHeader
        icone={<LayoutDashboard />}
        titulo="Transcrição de vídeos e gravações"
        subtitulo="Envie vídeos .mp4 ou grave pelo microfone e organize suas transcrições em coleções — 100% local."
      />

      <Section
        title="Coleções recentes"
        action={
          <Link href="/collections" className="text-sm font-medium text-primary-text hover:underline">
            Ver todas
          </Link>
        }
      >
        <CollectionsGrid
          collections={recentCollections}
          createOpen={createCollectionOpen}
          onCreateOpenChange={setCreateCollectionOpen}
        />
      </Section>

      <Section
        id="arquivos"
        title="Arquivos recentes"
        action={
          <Link href="/files" className="text-sm font-medium text-primary-text hover:underline">
            Ver todos
          </Link>
        }
      >
        <div className="space-y-4">
          <MediaIngest tab={ingestTab} onTabChange={setIngestTab} onSourceReady={setPending} />
          {notice && (
            <p role="status" className="tom-sucesso rounded-input border px-3 py-2 text-sm">
              {notice}
            </p>
          )}
          <FilesBrowser initialItems={recentMedia} tags={tags} pageSize={10} reloadKey={reloadKey} />
        </div>
      </Section>

      <TranscriptionSettingsModal
        source={pending}
        collections={allCollections}
        tags={tags}
        onClose={() => setPending(null)}
        onCreated={(media) => {
          setPending(null);
          setNotice(`"${media.title}" foi adicionado à fila de transcrição.`);
          setReloadKey((k) => k + 1);
          router.refresh();
        }}
      />
    </div>
  );
}
