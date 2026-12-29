import { Mic } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/belov/PageHeader";
import { Recorder } from "@/components/media/Recorder";
import { collectionModel } from "@/models/collection.model";
import { tagModel } from "@/models/tag.model";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Gravar áudio" };

export default async function RecorderPage() {
  const [collections, tags] = await Promise.all([collectionModel.list(), tagModel.list()]);

  return (
    <div className="max-w-3xl">
      <PageHeader
        icone={<Mic />}
        titulo="Gravar áudio"
        subtitulo="Grave diretamente pelo microfone do navegador, escolha o idioma e inicie a transcrição local."
      />
      <Recorder collections={collections} tags={tags} />
    </div>
  );
}
