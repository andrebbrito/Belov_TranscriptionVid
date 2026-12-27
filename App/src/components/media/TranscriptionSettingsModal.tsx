"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { TagPill } from "@/components/ui/TagPill";
import { apiFetch } from "@/lib/api-client";
import { LANGUAGES, type MediaSourceType } from "@/lib/constants";
import type { CollectionDTO, MediaFileDTO, TagDTO } from "@/lib/dto";

export type PendingSource = {
  sourceType: MediaSourceType;
  title: string;
  originalName?: string;
  sourceUrl?: string;
  file?: File;
};

type Props = {
  source: PendingSource | null;
  collections: CollectionDTO[];
  tags: TagDTO[];
  onClose: () => void;
  onCreated: (media: MediaFileDTO) => void;
};

/** Modal de Configurações de Transcrição: idioma, tradução, diarização, coleção e tags. */
export function TranscriptionSettingsModal({ source, collections, tags, onClose, onCreated }: Props) {
  return (
    <Modal open={source !== null} title="Configurações de transcrição" onClose={onClose}>
      {source && (
        <SettingsForm
          key={`${source.sourceType}:${source.originalName ?? source.sourceUrl ?? source.title}`}
          source={source}
          collections={collections}
          tags={tags}
          onClose={onClose}
          onCreated={onCreated}
        />
      )}
    </Modal>
  );
}

function SettingsForm({ source, collections, tags, onClose, onCreated }: Props & { source: PendingSource }) {
  const [title, setTitle] = useState(source.title);
  const [language, setLanguage] = useState("auto");
  const [translateTo, setTranslateTo] = useState("");
  const [diarization, setDiarization] = useState(true);
  const [collectionId, setCollectionId] = useState("");
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleTag = (id: string) => setTagIds((cur) => (cur.includes(id) ? cur.filter((t) => t !== id) : [...cur, id]));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const settings = {
        title: title.trim(),
        language,
        translateTo: translateTo || null,
        diarization,
        collectionId: collectionId || null,
        tagIds,
        sourceType: source.sourceType,
      };

      let media: MediaFileDTO;
      if (source.file) {
        const form = new FormData();
        form.append("file", source.file);
        form.append("settings", JSON.stringify(settings));
        media = await apiFetch<MediaFileDTO>("/api/media/upload", {
          method: "POST",
          body: form,
        });
      } else if (source.sourceType === "URL" && source.sourceUrl) {
        media = await apiFetch<MediaFileDTO>("/api/media/from-url", {
          method: "POST",
          body: JSON.stringify({ url: source.sourceUrl, settings }),
        });
      } else {
        media = await apiFetch<MediaFileDTO>("/api/media", {
          method: "POST",
          body: JSON.stringify({
            title: settings.title,
            sourceType: source.sourceType,
            sourceUrl: source.sourceUrl ?? null,
            originalName: source.originalName ?? null,
            language: settings.language,
            translateTo: settings.translateTo,
            diarization: settings.diarization,
            collectionId: settings.collectionId,
            tagIds: settings.tagIds,
          }),
        });
      }

      onCreated(media);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="label" htmlFor="ts-title">Título</label>
        <input id="ts-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
        {source.sourceUrl && <p className="mt-1 truncate text-xs text-slate-400">{source.sourceUrl}</p>}
        {source.file && (
          <p className="mt-1 text-xs text-slate-400">
            {source.file.name} · {(source.file.size / (1024 * 1024)).toFixed(2)} MB
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="ts-lang">Idioma de origem</label>
          <select id="ts-lang" className="input" value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="auto">Detectar automaticamente</option>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="ts-translate">Tradução</label>
          <select id="ts-translate" className="input" value={translateTo} onChange={(e) => setTranslateTo(e.target.value)}>
            <option value="">Nenhum</option>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
        </div>
      </div>

      <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5">
        <span>
          <span className="block text-sm font-medium">Diarização de falantes</span>
          <span className="block text-xs text-slate-500">Identifica quem está falando em cada trecho</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={diarization}
          onChange={(e) => setDiarization(e.target.checked)}
          className="h-5 w-9 cursor-pointer appearance-none rounded-full bg-slate-300 transition-colors before:block before:h-4 before:w-4 before:translate-x-0.5 before:rounded-full before:bg-white before:transition-transform checked:bg-brand-600 checked:before:translate-x-4"
        />
      </label>

      <div>
        <label className="label" htmlFor="ts-collection">Coleção</label>
        <select id="ts-collection" className="input" value={collectionId} onChange={(e) => setCollectionId(e.target.value)}>
          <option value="">Sem coleção</option>
          {collections.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {tags.length > 0 && (
        <div>
          <span className="label">Tags</span>
          <div className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <TagPill key={t.id} tag={t} active={tagIds.includes(t.id)} onClick={() => toggleTag(t.id)} />
            ))}
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex justify-end gap-2 pt-1">
        <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
        <button type="submit" className="btn-primary" disabled={saving || !title.trim()}>
          {saving ? "Enviando..." : "Iniciar transcrição"}
        </button>
      </div>
    </form>
  );
}
