import { FolderOpen } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/belov/PageHeader";
import { CollectionsGrid } from "@/components/dashboard/CollectionsGrid";
import { collectionModel } from "@/models/collection.model";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Coleções" };

export default async function CollectionsPage() {
  const collections = await collectionModel.list();
  return (
    <div>
      <PageHeader
        icone={<FolderOpen />}
        titulo="Coleções"
        subtitulo="Organize seus vídeos, gravações e transcrições em pastas temáticas."
      />
      <CollectionsGrid collections={collections} />
    </div>
  );
}
