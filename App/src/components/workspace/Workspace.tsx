"use client";

import { Download, Languages, Share2 } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { Modal } from "@/components/ui/Modal";
import { ExportModal } from "@/components/workspace/ExportModal";
import { MediaPlayer } from "@/components/workspace/MediaPlayer";
import { ShareModal } from "@/components/workspace/ShareModal";
import { findActiveSegmentId, TranscriptView } from "@/components/workspace/TranscriptView";
import { apiFetch } from "@/lib/api-client";
import type { MediaFileDTO, TranscriptSegmentDTO } from "@/lib/dto";

export type WorkspaceApi = {
  mediaId: string;
  seekTo: (ms: number) => void;
  highlightSegment: (segmentId: string) => void;
  segments: TranscriptSegmentDTO[];
  durationMs: number;
  /** Informa que existe ao menos um resumo (habilita "Resumo da IA" na exportação). */
  notifySummaryAvailable: () => void;
};

const WorkspaceContext = createContext<WorkspaceApi | null>(null);

/** Acesso ao player/transcrição do Workspace a partir de painéis filhos (Resumo, Chat). */
export function useWorkspace(): WorkspaceApi {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace deve ser usado dentro de <Workspace>.");
  return ctx;
}

type Props = {
  media: MediaFileDTO;
  hasMediaFile: boolean;
  initialSegments: TranscriptSegmentDTO[];
  hasSummary?: boolean;
  /** Posição inicial do player em ms (ex.: link de fonte `?t=`). */
  initialSeekMs?: number;
  /** Painéis adicionais (ex.: Resumo com IA) renderizados na coluna lateral. */
  side?: ReactNode;
  /** Conteúdo inferior (ex.: Chat com IA). */
  bottom?: ReactNode;
};

/** Workspace da transcrição: player sincronizado, edição inline, falantes, exportação e compartilhamento. */
export function Workspace({ media, hasMediaFile, initialSegments, hasSummary: initialHasSummary = false, initialSeekMs, side, bottom }: Props) {
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const [segments, setSegments] = useState(initialSegments);
  const [currentMs, setCurrentMs] = useState(initialSeekMs ?? 0);
  const [hasSummary, setHasSummary] = useState(initialHasSummary);
  const [follow, setFollow] = useState(true);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const hasTranslation = useMemo(() => segments.some((s) => !!s.translatedText), [segments]);
  const [showTranslation, setShowTranslation] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [isShared, setIsShared] = useState(media.isShared);
  const [rename, setRename] = useState<{ speakerId: string; value: string } | null>(null);
  const [renameError, setRenameError] = useState<string | null>(null);

  const durationMs = (media.durationSec ?? 0) * 1000 || segments.at(-1)?.endMs || 0;
  const activeId = useMemo(() => findActiveSegmentId(segments, currentMs), [segments, currentMs]);

  const seekTo = useCallback((ms: number) => {
    const el = mediaRef.current;
    setCurrentMs(ms);
    if (!el) return;
    el.currentTime = ms / 1000;
    void el.play().catch(() => undefined);
  }, []);

  const highlightSegment = useCallback((segmentId: string) => {
    setHighlightId(null);
    setTimeout(() => setHighlightId(segmentId), 0);
  }, []);

  const notifySummaryAvailable = useCallback(() => setHasSummary(true), []);

  const api = useMemo<WorkspaceApi>(
    () => ({ mediaId: media.id, seekTo, highlightSegment, segments, durationMs, notifySummaryAvailable }),
    [media.id, seekTo, highlightSegment, segments, durationMs, notifySummaryAvailable],
  );

  const saveText = async (segmentId: string, text: string) => {
    const updated = await apiFetch<TranscriptSegmentDTO>(`/api/transcripts/${segmentId}`, {
      method: "PATCH",
      body: JSON.stringify({ text }),
    });
    setSegments((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const submitRename = async () => {
    if (!rename) return;
    const label = rename.value.trim();
    if (!label) {
      setRenameError("Informe o nome do falante.");
      return;
    }
    try {
      await apiFetch(`/api/media/${media.id}/speakers`, {
        method: "PATCH",
        body: JSON.stringify({ speakerId: rename.speakerId, speakerLabel: label }),
      });
      setSegments((prev) => prev.map((s) => (s.speakerId === rename.speakerId ? { ...s, speakerLabel: label } : s)));
      setRename(null);
    } catch (err) {
      setRenameError((err as Error).message);
    }
  };

  return (
    <WorkspaceContext.Provider value={api}>
      <div className="flex flex-wrap items-center gap-2">
        {hasTranslation && (
          <button
            type="button"
            className={showTranslation ? "btn-primary" : "btn-secondary"}
            onClick={() => setShowTranslation((v) => !v)}
          >
            <Languages size={16} /> {showTranslation ? "Exibindo tradução" : "Ver tradução"}
          </button>
        )}
        <label className="ml-auto flex items-center gap-2 text-xs text-slate-500">
          <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} />
          Acompanhar reprodução
        </label>
        <button type="button" className="btn-secondary" onClick={() => setExportOpen(true)}>
          <Download size={16} /> Exportar
        </button>
        <button type="button" className="btn-primary" onClick={() => setShareOpen(true)}>
          <Share2 size={16} /> {isShared ? "Compartilhado" : "Compartilhar"}
        </button>
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="card order-2 max-h-[72vh] min-w-0 overflow-y-auto p-3 lg:order-1">
          <TranscriptView
            segments={segments}
            activeSegmentId={activeId}
            highlightSegmentId={highlightId}
            durationMs={durationMs}
            showTranslation={showTranslation}
            followPlayback={follow}
            onSeek={seekTo}
            onSaveText={saveText}
            onRenameSpeaker={(speakerId, currentLabel) => {
              setRenameError(null);
              setRename({ speakerId, value: currentLabel });
            }}
          />
        </section>

        <aside className="order-1 space-y-4 lg:order-2">
          <div className="card p-3 lg:sticky lg:top-4">
            {hasMediaFile ? (
              <MediaPlayer
                src={`/api/media/${media.id}/stream`}
                mimeType={media.mimeType}
                mediaRef={mediaRef}
                onTimeUpdate={setCurrentMs}
                initialSeekMs={initialSeekMs}
              />
            ) : (
              <p className="py-6 text-center text-sm text-slate-400">Mídia original indisponível para reprodução.</p>
            )}
          </div>
          {side}
        </aside>
      </div>

      {bottom}

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        mediaId={media.id}
        hasTranslation={hasTranslation}
        hasSummary={hasSummary}
        hasMediaFile={hasMediaFile}
      />
      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        mediaId={media.id}
        isShared={isShared}
        canShare={media.status === "COMPLETED"}
        onChange={setIsShared}
      />
      <Modal
        open={rename !== null}
        onClose={() => setRename(null)}
        title="Renomear falante"
        size="sm"
        footer={
          <>
            <button type="button" className="btn-ghost" onClick={() => setRename(null)}>
              Cancelar
            </button>
            <button type="button" className="btn-primary" onClick={() => void submitRename()}>
              Salvar
            </button>
          </>
        }
      >
        <label className="label" htmlFor="speaker-name">
          Nome do falante
        </label>
        <input
          id="speaker-name"
          className="input"
          autoFocus
          value={rename?.value ?? ""}
          maxLength={80}
          onChange={(e) => rename && setRename({ ...rename, value: e.target.value })}
          onKeyDown={(e) => e.key === "Enter" && void submitRename()}
        />
        <p className="mt-2 text-xs text-slate-500">O novo nome será aplicado a todos os trechos deste falante.</p>
        {renameError && <p className="mt-2 text-sm text-red-600">{renameError}</p>}
      </Modal>
    </WorkspaceContext.Provider>
  );
}
