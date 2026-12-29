import { Files } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/belov/PageHeader";
import { FilesBrowser } from "@/components/dashboard/FilesBrowser";
import { mediaFileModel } from "@/models/mediaFile.model";
import { tagModel } from "@/models/tag.model";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Todos os arquivos" };

export default async function FilesPage() {
  const [media, tags] = await Promise.all([mediaFileModel.list({ page: 1, pageSize: 100 }), tagModel.list()]);
  return (
    <div>
      <PageHeader
        icone={<Files />}
        titulo="Todos os arquivos"
        subtitulo={`${media.total} arquivo(s) de vídeo e áudio disponíveis na biblioteca local de transcrições.`}
      />
      <FilesBrowser initialItems={media.items} tags={tags} pageSize={100} />
    </div>
  );
}
