import { ArrowLeft, Folder } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/belov/PageHeader";
import { FilesBrowser } from "@/components/dashboard/FilesBrowser";
import { collectionModel } from "@/models/collection.model";
import { mediaFileModel } from "@/models/mediaFile.model";
import { tagModel } from "@/models/tag.model";

export const dynamic = "force-dynamic";

export default async function CollectionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const collection = await collectionModel.findById(id);
  if (!collection) notFound();
  const [media, tags] = await Promise.all([
    mediaFileModel.list({ collectionId: id, page: 1, pageSize: 100 }),
    tagModel.list(),
  ]);

  return (
    <div>
      <Link href="/collections" className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted hover:text-main">
        <ArrowLeft size={14} /> Voltar para Coleções
      </Link>
      <PageHeader
        icone={<Folder />}
        titulo={collection.name}
        subtitulo={`${collection.mediaCount} arquivo(s) organizados nesta coleção.`}
      />
      <FilesBrowser initialItems={media.items} tags={tags} collectionId={id} pageSize={100} />
    </div>
  );
}
