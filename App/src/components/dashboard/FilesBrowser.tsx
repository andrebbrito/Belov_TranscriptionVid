"use client";

import { FileAudio } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DropdownMenu } from "@/components/ui/DropdownMenu";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TagPill } from "@/components/ui/TagPill";
import { apiFetch } from "@/lib/api-client";
import type { CollectionDTO, MediaFileDTO, MediaStatusDTO, Paginated, TagDTO } from "@/lib/dto";
import { formatDateTime } from "@/lib/time";

type Props = {
  initialItems: MediaFileDTO[];
  tags: TagDTO[];
  /** Filtra por coleção (página /collections/[id]). */
  collectionId?: string;
  pageSize?: number;
  /** Incrementar para forçar recarga (ex.: após criar um arquivo). */
  reloadKey?: number;
};

/** Filtro por tags (pills) + tabela de arquivos (Nome, Coleção, Duração, Status, Data de criação, Ação). */
export function FilesBrowser({ initialItems, tags, collectionId, pageSize = 20, reloadKey = 0 }: Props) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [stagesById, setStagesById] = useState<Record<string, string>>({});
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<MediaFileDTO | null>(null);
  const [collections, setCollections] = useState<CollectionDTO[]>([]);
  const [savingCollectionId, setSavingCollectionId] = useState<string | null>(null);
  const firstRun = useRef(true);
  const seq = useRef(0);

  async function reload(tagIds: string[]) {
    const current = ++seq.current;
    setLoading(true);
    const params = new URLSearchParams({ pageSize: String(pageSize) });
    if (tagIds.length) params.set("tagIds", tagIds.join(","));
    if (collectionId) params.set("collectionId", collectionId);
    try {
      const data = await apiFetch<Paginated<MediaFileDTO>>(`/api/media?${params}`);
      if (current === seq.current) {
        setItems(data.items);
        setError(null);
      }
    } catch (err) {
      if (current === seq.current) setError((err as Error).message);
    } finally {
      if (current === seq.current) setLoading(false);
    }
  }

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    void reload(selectedTags);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  useEffect(() => {
    let cancelled = false;
    apiFetch<CollectionDTO[]>("/api/collections")
      .then((list) => {
        if (!cancelled) setCollections([...list].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")));
      })
      .catch(() => {
        /* seletor continua mostrando apenas a coleção atual */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function changeCollection(m: MediaFileDTO, value: string) {
    const nextId = value || null;
    if ((m.collection?.id ?? null) === nextId) return;
    setSavingCollectionId(m.id);
    try {
      const updated = await apiFetch<MediaFileDTO>(`/api/media/${m.id}`, {
        method: "PATCH",
        body: JSON.stringify({ collectionId: nextId }),
      });
      setItems((cur) =>
        collectionId && updated.collection?.id !== collectionId
          ? cur.filter((i) => i.id !== m.id)
          : cur.map((i) => (i.id === updated.id ? updated : i)),
      );
      setError(null);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingCollectionId(null);
    }
  }

  // Polling controlado para arquivos em andamento (QUEUED / PROCESSING)
  const pendingIdsKey = items
    .filter((i) => i.status === "QUEUED" || i.status === "PROCESSING")
    .map((i) => i.id)
    .join(",");

  useEffect(() => {
    if (!pendingIdsKey) return;
    const ids = pendingIdsKey.split(",");
    let cancelled = false;

    const timer = window.setInterval(() => {
      void Promise.all(
        ids.map((id) =>
          apiFetch<MediaStatusDTO>(`/api/media/${id}/status`).catch(() => null),
        ),
      ).then((results) => {
        if (cancelled) return;
        const byId = new Map<string, MediaStatusDTO>();
        let anyCompleted = false;
        for (const r of results) {
          if (r) {
            byId.set(r.id, r);
            if (r.status === "COMPLETED") anyCompleted = true;
          }
        }
        if (byId.size === 0) return;

        setItems((cur) =>
          cur.map((item) => {
            const st = byId.get(item.id);
            if (!st) return item;
            if (item.status === st.status && item.progress === st.progress && item.errorMessage === st.errorMessage) {
              return item;
            }
            return { ...item, status: st.status, progress: st.progress, errorMessage: st.errorMessage };
          }),
        );

        setStagesById((cur) => {
          const next = { ...cur };
          for (const [id, st] of byId.entries()) {
            if (st.stage) next[id] = st.stage;
          }
          return next;
        });

        if (anyCompleted) {
          void reload(selectedTags);
        }
      });
    }, 2500);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingIdsKey]);

  function toggleTag(id: string) {
    const next = selectedTags.includes(id) ? selectedTags.filter((t) => t !== id) : [...selectedTags, id];
    setSelectedTags(next);
    void reload(next);
  }

  async function remove(m: MediaFileDTO) {
    if (!window.confirm(`Excluir "${m.title}"? A transcrição e os dados associados serão removidos.`)) return;
    try {
      await apiFetch<void>(`/api/media/${m.id}`, { method: "DELETE" });
      setItems((cur) => cur.filter((i) => i.id !== m.id));
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="space-y-3">
      {tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Filtrar por tags:</span>
          {tags.map((t) => (
            <TagPill key={t.id} tag={t} active={selectedTags.includes(t.id)} onClick={() => toggleTag(t.id)} />
          ))}
          {selectedTags.length > 0 && (
            <button
              type="button"
              className="cursor-pointer text-xs text-brand-600 hover:underline"
              onClick={() => {
                setSelectedTags([]);
                void reload([]);
              }}
            >
              Limpar
            </button>
          )}
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className={`card overflow-visible ${loading ? "opacity-60" : ""}`}>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Nome</th>
              <th className="px-4 py-3 font-medium">Coleção</th>
              <th className="px-4 py-3 font-medium">Duração</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Data de criação</th>
              <th className="px-4 py-3 text-right font-medium">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                  {selectedTags.length ? "Nenhum arquivo com as tags selecionadas." : "Nenhum arquivo ainda. Envie sua primeira mídia."}
                </td>
              </tr>
            )}
            {items.map((m) => (
              <tr key={m.id} className="hover:bg-slate-50/60">
                <td className="max-w-xs px-4 py-3">
                  <div className="flex items-center gap-2">
                    <FileAudio size={16} className="shrink-0 text-brand-600" />
                    <span className="truncate font-medium">{m.title}</span>
                  </div>
                  {m.tags.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1 pl-6">
                      {m.tags.map((t) => (
                        <TagPill key={t.id} tag={t} small />
                      ))}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <CollectionSelect
                    media={m}
                    collections={collections}
                    saving={savingCollectionId === m.id}
                    onChange={(value) => void changeCollection(m, value)}
                  />
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600">{m.durationLabel}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={m.status} />
                      {(m.status === "QUEUED" || m.status === "PROCESSING") && (
                        <span className="font-mono text-[11px] text-slate-500">{m.progress}%</span>
                      )}
                    </div>
                    {(m.status === "QUEUED" || m.status === "PROCESSING") && stagesById[m.id] && (
                      <span className="max-w-[220px] truncate text-[11px] text-slate-500" title={stagesById[m.id]}>
                        {stagesById[m.id]}
                      </span>
                    )}
                    {m.status === "ERROR" && m.errorMessage && (
                      <span className="max-w-[200px] truncate text-[11px] text-red-600" title={m.errorMessage}>
                        {m.errorMessage}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-600">{formatDateTime(m.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`/files/${m.id}`} className="btn-secondary px-3 py-1 text-xs">Ver</Link>
                    <DropdownMenu
                      items={[
                        { label: "Renomear", onSelect: () => setRenaming(m) },
                        { label: "Excluir", onSelect: () => void remove(m), danger: true },
                      ]}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <RenameModal
        media={renaming}
        onClose={() => setRenaming(null)}
        onSaved={(updated) => {
          setItems((cur) => cur.map((i) => (i.id === updated.id ? updated : i)));
          setRenaming(null);
          router.refresh();
        }}
      />
    </div>
  );
}

/** Seletor inline da coleção do arquivo (uma coleção por arquivo; vazio = "Sem coleção"). */
function CollectionSelect({
  media,
  collections,
  saving,
  onChange,
}: {
  media: MediaFileDTO;
  collections: CollectionDTO[];
  saving: boolean;
  onChange: (value: string) => void;
}) {
  const current = media.collection;
  // Garante que a coleção atual apareça mesmo antes da lista carregar.
  const options = current && !collections.some((c) => c.id === current.id) ? [current, ...collections] : collections;
  return (
    <select
      aria-label={`Coleção de ${media.title}`}
      title={current ? `Coleção: ${current.name}` : "Sem coleção — clique para classificar"}
      className={`max-w-[180px] cursor-pointer truncate rounded-md border border-transparent bg-transparent px-1.5 py-1 text-sm hover:border-slate-200 hover:bg-white focus:border-brand-500 focus:outline-none disabled:cursor-wait disabled:opacity-60 ${
        current ? "text-slate-600" : "italic text-slate-400"
      }`}
      value={current?.id ?? ""}
      disabled={saving}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">Sem coleção</option>
      {options.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
}

function RenameModal({ media, onClose, onSaved }: { media: MediaFileDTO | null; onClose: () => void; onSaved: (m: MediaFileDTO) => void }) {
  return (
    <Modal open={media !== null} title="Renomear arquivo" onClose={onClose} size="sm">
      {media && <RenameForm key={media.id} media={media} onClose={onClose} onSaved={onSaved} />}
    </Modal>
  );
}

function RenameForm({ media, onClose, onSaved }: { media: MediaFileDTO; onClose: () => void; onSaved: (m: MediaFileDTO) => void }) {
  const [title, setTitle] = useState(media.title);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      onSaved(await apiFetch<MediaFileDTO>(`/api/media/${media.id}`, { method: "PATCH", body: JSON.stringify({ title }) }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <input autoFocus className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
        <button type="submit" className="btn-primary" disabled={saving || !title.trim()}>Salvar</button>
      </div>
    </form>
  );
}
