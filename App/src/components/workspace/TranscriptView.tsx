"use client";

import { Check, Pencil, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { TranscriptSegmentDTO } from "@/lib/dto";
import { formatTimestamp } from "@/lib/time";

const SPEAKER_COLORS = ["text-brand-700", "text-violet-700", "text-emerald-700", "text-amber-700", "text-rose-700", "text-cyan-700"];

function speakerColor(speakerId: string | null): string {
  if (speakerId === null) return "text-slate-600";
  const n = [...speakerId].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return SPEAKER_COLORS[n % SPEAKER_COLORS.length];
}

/** Segmento ativo: último cujo início é <= tempo atual e que ainda não terminou. */
export function findActiveSegmentId(segments: TranscriptSegmentDTO[], currentMs: number): string | null {
  let active: TranscriptSegmentDTO | null = null;
  for (const seg of segments) {
    if (seg.startMs <= currentMs) active = seg;
    else break;
  }
  if (!active) return null;
  return currentMs <= active.endMs + 1000 ? active.id : null;
}

type Props = {
  segments: TranscriptSegmentDTO[];
  activeSegmentId: string | null;
  highlightSegmentId?: string | null;
  durationMs: number;
  showTranslation: boolean;
  followPlayback: boolean;
  readOnly?: boolean;
  onSeek: (ms: number) => void;
  onSaveText?: (segmentId: string, text: string) => Promise<void>;
  onRenameSpeaker?: (speakerId: string, currentLabel: string) => void;
};

export function TranscriptView({
  segments,
  activeSegmentId,
  highlightSegmentId,
  durationMs,
  showTranslation,
  followPlayback,
  readOnly,
  onSeek,
  onSaveText,
  onRenameSpeaker,
}: Props) {
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!followPlayback || !activeSegmentId) return;
    document.getElementById(`seg-${activeSegmentId}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeSegmentId, followPlayback]);

  useEffect(() => {
    if (!highlightSegmentId) return;
    document.getElementById(`seg-${highlightSegmentId}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [highlightSegmentId]);

  const save = async () => {
    if (!editing || !onSaveText) return;
    const text = editing.text.trim();
    if (!text) {
      setError("O texto do trecho não pode ficar vazio.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSaveText(editing.id, text);
      setEditing(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (segments.length === 0) {
    return <p className="px-2 py-10 text-center text-sm text-slate-400">Nenhum trecho de transcrição disponível.</p>;
  }

  return (
    <ol className="space-y-1">
      {segments.map((seg) => {
        const isActive = seg.id === activeSegmentId;
        const isHighlight = seg.id === highlightSegmentId;
        const isEditing = editing?.id === seg.id;
        const label = seg.speakerLabel ?? (seg.speakerId !== null ? `Falante ${seg.speakerId}` : null);
        const translated = showTranslation && seg.translatedText;
        return (
          <li
            key={seg.id}
            id={`seg-${seg.id}`}
            className={`group rounded-lg px-3 py-2 transition-colors ${
              isActive ? "bg-brand-50 ring-1 ring-brand-200" : isHighlight ? "bg-amber-50 ring-1 ring-amber-200" : "hover:bg-slate-50"
            }`}
          >
            <div className="mb-0.5 flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => onSeek(seg.startMs)}
                className="rounded px-1 font-mono text-brand-600 hover:bg-brand-100"
                title="Reproduzir a partir deste ponto"
              >
                {formatTimestamp(seg.startMs, durationMs)}
              </button>
              {label &&
                (readOnly || !onRenameSpeaker || seg.speakerId === null ? (
                  <span className={`font-semibold ${speakerColor(seg.speakerId)}`}>{label}</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onRenameSpeaker(seg.speakerId!, label)}
                    className={`font-semibold hover:underline ${speakerColor(seg.speakerId)}`}
                    title="Renomear falante em toda a transcrição"
                  >
                    {label}
                  </button>
                ))}
              {seg.editedAt && <span className="text-slate-400">· editado</span>}
              {!readOnly && onSaveText && !isEditing && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setEditing({ id: seg.id, text: seg.text });
                  }}
                  className="ml-auto rounded p-1 text-slate-400 opacity-0 group-hover:opacity-100 hover:bg-slate-200 hover:text-slate-700 focus:opacity-100"
                  aria-label="Editar trecho"
                >
                  <Pencil size={13} />
                </button>
              )}
            </div>

            {isEditing ? (
              <div className="space-y-2">
                <textarea
                  className="input min-h-20"
                  value={editing.text}
                  autoFocus
                  onChange={(e) => setEditing({ id: seg.id, text: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setEditing(null);
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) void save();
                  }}
                />
                {error && <p className="text-xs text-red-600">{error}</p>}
                <div className="flex justify-end gap-2">
                  <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => setEditing(null)} disabled={saving}>
                    <X size={13} /> Cancelar
                  </button>
                  <button type="button" className="btn-primary px-2 py-1 text-xs" onClick={() => void save()} disabled={saving}>
                    <Check size={13} /> {saving ? "Salvando..." : "Salvar"}
                  </button>
                </div>
              </div>
            ) : (
              <p
                className={`text-[15px] leading-relaxed ${readOnly ? "" : "cursor-pointer"} text-slate-800`}
                onClick={() => onSeek(seg.startMs)}
              >
                {translated ? seg.translatedText : seg.text}
                {translated && <span className="mt-0.5 block text-xs text-slate-400">{seg.text}</span>}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
