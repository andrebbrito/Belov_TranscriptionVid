"use client";

import { useMemo, useRef, useState } from "react";
import { MediaPlayer } from "@/components/workspace/MediaPlayer";
import { findActiveSegmentId, TranscriptView } from "@/components/workspace/TranscriptView";
import type { PublicMediaDTO, TranscriptSegmentDTO } from "@/lib/dto";

/** Visualização pública somente leitura: player + transcrição sincronizados, sem ações de edição. */
export function PublicTranscript({
  media,
  segments,
  streamUrl,
}: {
  media: PublicMediaDTO;
  segments: TranscriptSegmentDTO[];
  streamUrl: string;
}) {
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const [currentMs, setCurrentMs] = useState(0);
  const hasTranslation = segments.some((s) => !!s.translatedText);
  const [showTranslation, setShowTranslation] = useState(false);
  const activeId = useMemo(() => findActiveSegmentId(segments, currentMs), [segments, currentMs]);
  const durationMs = (media.durationSec ?? 0) * 1000 || segments.at(-1)?.endMs || 0;

  const seek = (ms: number) => {
    setCurrentMs(ms);
    const el = mediaRef.current;
    if (!el) return;
    el.currentTime = ms / 1000;
    void el.play().catch(() => undefined);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className="card order-2 min-w-0 p-3 lg:order-1">
        {hasTranslation && (
          <div className="mb-2 flex justify-end">
            <button type="button" className="btn-secondary text-xs" onClick={() => setShowTranslation((v) => !v)}>
              {showTranslation ? "Ver original" : "Ver tradução"}
            </button>
          </div>
        )}
        <TranscriptView
          segments={segments}
          activeSegmentId={activeId}
          durationMs={durationMs}
          showTranslation={showTranslation}
          followPlayback
          readOnly
          onSeek={seek}
        />
      </section>
      <aside className="order-1 lg:order-2">
        <div className="card p-3 lg:sticky lg:top-4">
          <MediaPlayer src={streamUrl} mimeType={media.mimeType} mediaRef={mediaRef} onTimeUpdate={setCurrentMs} />
        </div>
      </aside>
    </div>
  );
}
