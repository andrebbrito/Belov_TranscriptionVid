"use client";

import { Folder, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CollectionFormModal } from "@/components/dashboard/CollectionFormModal";
import { DropdownMenu } from "@/components/ui/DropdownMenu";
import { apiFetch } from "@/lib/api-client";
import type { CollectionDTO } from "@/lib/dto";

type Props = {
  collections: CollectionDTO[];
  /** Controle externo do modal de criação (ex.: atalho "Nova coleção"). */
  createOpen?: boolean;
  onCreateOpenChange?: (open: boolean) => void;
};

/** Cards de coleções com contagem, menu `...` (editar/excluir) e card `+ Adicionar coleção`. */
export function CollectionsGrid({ collections, createOpen, onCreateOpenChange }: Props) {
  const router = useRouter();
  const [internalCreate, setInternalCreate] = useState(false);
  const [editing, setEditing] = useState<CollectionDTO | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isCreateOpen = createOpen ?? internalCreate;
  const setCreateOpen = onCreateOpenChange ?? setInternalCreate;

  async function remove(c: CollectionDTO) {
    const msg = c.mediaCount > 0
      ? `Excluir a coleção "${c.name}"? Os ${c.mediaCount} arquivo(s) ficarão sem coleção.`
      : `Excluir a coleção "${c.name}"?`;
    if (!window.confirm(msg)) return;
    try {
      await apiFetch<void>(`/api/collections/${c.id}`, { method: "DELETE" });
      setError(null);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {collections.map((c) => (
          <div key={c.id} className="card flex items-center pr-2 transition-shadow hover:shadow-md">
          <Link href={`/collections/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-4">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
              style={{ backgroundColor: `${c.color ?? "#64748b"}1a`, color: c.color ?? "#64748b" }}
            >
              <Folder size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{c.name}</span>
              <span className="block text-xs text-slate-500">
                {c.mediaCount} {c.mediaCount === 1 ? "arquivo" : "arquivos"}
              </span>
            </span>
          </Link>
            <DropdownMenu
              items={[
                { label: "Editar", onSelect: () => setEditing(c) },
                { label: "Excluir", onSelect: () => void remove(c), danger: true },
              ]}
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="flex min-h-[72px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 text-sm font-medium text-slate-500 hover:border-brand-500 hover:text-brand-600"
        >
          <Plus size={16} /> Adicionar coleção
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <CollectionFormModal
        open={isCreateOpen || editing !== null}
        collection={editing}
        onClose={() => {
          setCreateOpen(false);
          setEditing(null);
        }}
        onSaved={() => {
          setCreateOpen(false);
          setEditing(null);
          router.refresh();
        }}
      />
    </>
  );
}
