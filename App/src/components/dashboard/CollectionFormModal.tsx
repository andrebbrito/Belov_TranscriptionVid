"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { apiFetch } from "@/lib/api-client";
import { COLLECTION_COLORS } from "@/lib/constants";
import type { CollectionDTO } from "@/lib/dto";

type Props = {
  open: boolean;
  /** Coleção em edição; ausente = criação. */
  collection?: CollectionDTO | null;
  onClose: () => void;
  onSaved: (collection: CollectionDTO) => void;
};

export function CollectionFormModal({ open, collection, onClose, onSaved }: Props) {
  return (
    <Modal open={open} title={collection ? "Editar coleção" : "Adicionar coleção"} onClose={onClose} size="sm">
      {open && <CollectionForm key={collection?.id ?? "new"} collection={collection} onClose={onClose} onSaved={onSaved} />}
    </Modal>
  );
}

function CollectionForm({ collection, onClose, onSaved }: Omit<Props, "open">) {
  const [name, setName] = useState(collection?.name ?? "");
  const [color, setColor] = useState(collection?.color ?? COLLECTION_COLORS[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const saved = await apiFetch<CollectionDTO>(collection ? `/api/collections/${collection.id}` : "/api/collections", {
        method: collection ? "PATCH" : "POST",
        body: JSON.stringify({ name, color }),
      });
      onSaved(saved);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="label" htmlFor="col-name">Nome</label>
        <input id="col-name" autoFocus className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
      </div>
      <div>
        <span className="label">Cor</span>
        <div className="flex flex-wrap gap-2">
          {COLLECTION_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Cor ${c}`}
              aria-pressed={color === c}
              onClick={() => setColor(c)}
              className={`h-7 w-7 cursor-pointer rounded-full ring-offset-2 ring-offset-surface ${color === c ? "ring-2 ring-primary" : ""}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>
      {error && <p className="text-sm text-danger-text">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
        <button type="submit" className="btn-primary" disabled={saving || !name.trim()}>
          {saving ? "Salvando..." : collection ? "Salvar" : "Adicionar"}
        </button>
      </div>
    </form>
  );
}
