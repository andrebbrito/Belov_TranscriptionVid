import { ArrowLeft, Folder } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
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
    <div className="mx-auto max-w-6xl px-8 py-8">
      <Link href="/collections" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft size={14} /> Coleções
      </Link>
      <div className="mb-6 flex items-center gap-3">
        <span
          className="flex h-10 w-10 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${collection.color ?? "#64748b"}1a`, color: collection.color ?? "#64748b" }}
        >
          <Folder size={20} />
        </span>
        <div>
          <h1 className="text-2xl font-semibold">{collection.name}</h1>
          <p className="text-sm text-slate-500">{collection.mediaCount} arquivo(s)</p>
        </div>
      </div>
      <FilesBrowser initialItems={media.items} tags={tags} collectionId={id} pageSize={100} />
    </div>
  );
}
