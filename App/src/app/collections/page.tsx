import type { Metadata } from "next";
import { CollectionsGrid } from "@/components/dashboard/CollectionsGrid";
import { collectionModel } from "@/models/collection.model";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Coleções" };

export default async function CollectionsPage() {
  const collections = await collectionModel.list();
  return (
    <div className="mx-auto max-w-6xl px-8 py-8">
      <h1 className="text-2xl font-semibold">Coleções</h1>
      <p className="mt-1 mb-6 text-sm text-slate-500">Organize seus arquivos em pastas temáticas.</p>
      <CollectionsGrid collections={collections} />
    </div>
  );
}
