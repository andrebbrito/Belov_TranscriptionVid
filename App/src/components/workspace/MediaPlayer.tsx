"use client";

import type { RefObject } from "react";

type Props = {
  src: string;
  mimeType: string | null;
  mediaRef: RefObject<HTMLMediaElement | null>;
  onTimeUpdate: (ms: number) => void;
  /** Posição inicial aplicada quando os metadados carregam. */
  initialSeekMs?: number;
};

/** Player de áudio/vídeo nativo alimentado por streaming com HTTP Range. */
export function MediaPlayer({ src, mimeType, mediaRef, onTimeUpdate, initialSeekMs }: Props) {
  const isVideo = (mimeType ?? "").startsWith("video/");
  const common = {
    src,
    controls: true,
    preload: "metadata" as const,
    onTimeUpdate: (e: React.SyntheticEvent<HTMLMediaElement>) => onTimeUpdate(e.currentTarget.currentTime * 1000),
    onSeeked: (e: React.SyntheticEvent<HTMLMediaElement>) => onTimeUpdate(e.currentTarget.currentTime * 1000),
    onLoadedMetadata: (e: React.SyntheticEvent<HTMLMediaElement>) => {
      if (initialSeekMs && e.currentTarget.currentTime === 0) e.currentTarget.currentTime = initialSeekMs / 1000;
    },
  };

  return isVideo ? (
    <video
      {...common}
      ref={(el) => {
        mediaRef.current = el;
      }}
      className="aspect-video w-full rounded-lg bg-black"
      playsInline
    />
  ) : (
    <audio
      {...common}
      ref={(el) => {
        mediaRef.current = el;
      }}
      className="w-full"
    />
  );
}
