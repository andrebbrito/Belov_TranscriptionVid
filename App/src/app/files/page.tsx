import type { Metadata } from "next";
import { FilesBrowser } from "@/components/dashboard/FilesBrowser";
import { mediaFileModel } from "@/models/mediaFile.model";
import { tagModel } from "@/models/tag.model";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Todos os arquivos" };

export default async function FilesPage() {
  const [media, tags] = await Promise.all([mediaFileModel.list({ page: 1, pageSize: 100 }), tagModel.list()]);
  return (
    <div className="mx-auto max-w-6xl px-8 py-8">
      <h1 className="text-2xl font-semibold">Todos os arquivos</h1>
      <p className="mt-1 mb-6 text-sm text-slate-500">{media.total} arquivo(s) na biblioteca.</p>
      <FilesBrowser initialItems={media.items} tags={tags} pageSize={100} />
    </div>
  );
}
