"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { CollectionsGrid } from "@/components/dashboard/CollectionsGrid";
import { FilesBrowser } from "@/components/dashboard/FilesBrowser";
import { LibraryAskBar } from "@/components/dashboard/LibraryAskBar";
import { MediaIngest, type IngestTab } from "@/components/dashboard/MediaIngest";
import { QuickStartGrid, type QuickAction } from "@/components/dashboard/QuickStartGrid";
import { TranscriptionSettingsModal, type PendingSource } from "@/components/media/TranscriptionSettingsModal";
import type { CollectionDTO, DashboardDTO } from "@/lib/dto";

type Props = DashboardDTO & { allCollections: CollectionDTO[] };

function Section({ title, action, children, id }: { title: string; action?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold">{title}</h2>
        {action}
      </div>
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

  function onQuickAction(action: QuickAction) {
    if (action === "new-collection") {
      setCreateCollectionOpen(true);
      return;
    }
    setIngestTab(action);
    document.getElementById("arquivos")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-8 py-8">
      <header>
        <h1 className="text-2xl font-semibold">Sua biblioteca de conhecimento</h1>
        <p className="mt-1 text-sm text-slate-500">Transcreva, organize e explore suas gravações em um só lugar.</p>
        <LibraryAskBar />
      </header>

      <Section title="Começar">
        <QuickStartGrid onAction={onQuickAction} />
      </Section>

      <Section
        title="Coleções recentes"
        action={<Link href="/collections" className="text-sm font-medium text-brand-600 hover:underline">Ver todas</Link>}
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
        action={<Link href="/files" className="text-sm font-medium text-brand-600 hover:underline">Ver todos</Link>}
      >
        <div className="space-y-4">
          <MediaIngest tab={ingestTab} onTabChange={setIngestTab} onSourceReady={setPending} />
          {notice && (
            <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>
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
