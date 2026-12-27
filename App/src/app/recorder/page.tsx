import type { Metadata } from "next";
import { Recorder } from "@/components/media/Recorder";
import { collectionModel } from "@/models/collection.model";
import { tagModel } from "@/models/tag.model";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Anotador de reuniões" };

export default async function RecorderPage() {
  const [collections, tags] = await Promise.all([collectionModel.list(), tagModel.list()]);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-8 py-8">
      <header>
        <h1 className="text-2xl font-semibold">Anotador de reuniões</h1>
        <p className="mt-1 text-sm text-slate-500">
          Grave áudio diretamente pelo microfone do navegador, escolha o idioma e inicie a transcrição automática.
        </p>
      </header>
      <Recorder collections={collections} tags={tags} />
    </div>
  );
}
