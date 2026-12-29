"use client";

import { Mic, Square, Upload } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PendingSource } from "@/components/media/TranscriptionSettingsModal";
import { SUPPORTED_MEDIA_EXTENSIONS } from "@/lib/constants";
import { formatDuration } from "@/lib/time";
import { fileBaseName, fileExtension } from "@/lib/url";

export type IngestTab = "upload" | "mic";

const TABS: { id: IngestTab; label: string; icon: typeof Upload }[] = [
  { id: "upload", label: "Upload (.mp4)", icon: Upload },
  { id: "mic", label: "Microfone", icon: Mic },
];

type Props = { tab: IngestTab; onTabChange: (tab: IngestTab) => void; onSourceReady: (source: PendingSource) => void };

/** Dropzone focada em Upload de vídeo (.mp4) e gravação ao vivo via Microfone. */
export function MediaIngest({ tab, onTabChange, onSourceReady }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function handleFile(file: File | undefined) {
    if (!file) return;
    const ext = fileExtension(file.name);
    if (!(SUPPORTED_MEDIA_EXTENSIONS as readonly string[]).includes(ext)) {
      setError(`Formato não suportado (${ext || "sem extensão"}). Envie um arquivo de vídeo .mp4.`);
      return;
    }
    setError(null);
    onSourceReady({ sourceType: "UPLOAD", title: fileBaseName(file.name), originalName: file.name, file });
  }

  async function startQuickRecording() {
    setError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Seu navegador não suporta gravação de áudio via microfone.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";
      const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = rec;
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setRecording(false);
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        const fileName = `gravacao-${Date.now()}.webm`;
        const file = new File([blob], fileName, { type: blob.type });
        const now = new Date();
        onSourceReady({
          sourceType: "RECORDING",
          title: `Gravação ${now.toLocaleDateString("pt-BR")} ${now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`,
          originalName: fileName,
          file,
        });
      };
      rec.start(250);
      setElapsedSec(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    } catch (err) {
      setError(`Não foi possível acessar o microfone: ${(err as Error).message}`);
    }
  }

  function stopQuickRecording() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }

  return (
    <div className="card p-4">
      <div className="mb-3 flex gap-1" role="tablist">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => {
              setError(null);
              onTabChange(id);
            }}
            className={`btn px-3 py-1.5 ${tab === id ? "tom-info border" : "text-muted hover:bg-surface-hover hover:text-main"}`}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {tab === "upload" && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files[0]);
          }}
          onClick={() => inputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-card border-2 border-dashed px-6 py-10 text-center transition-colors ${
            dragging ? "border-primary bg-primary/10" : "border-border bg-bg/60 hover:border-primary"
          }`}
        >
          <Upload className="mb-2 text-primary" size={28} />
          <p className="text-sm font-medium text-main">Arraste e solte seu arquivo de vídeo (.mp4) aqui</p>
          <p className="mt-1 text-xs text-muted">ou clique para selecionar · apenas .mp4</p>
          <input
            ref={inputRef}
            type="file"
            hidden
            accept=".mp4,video/mp4"
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      )}

      {tab === "mic" && (
        <div className="flex flex-col items-center gap-3 rounded-card border-2 border-dashed border-border bg-bg/60 px-6 py-8 text-center">
          <Mic className={recording ? "animate-pulse text-danger" : "text-primary"} size={28} />
          {recording ? (
            <>
              <p className="font-mono text-lg font-semibold text-danger-text">{formatDuration(elapsedSec)}</p>
              <button type="button" className="btn bg-danger text-white hover:opacity-90" onClick={stopQuickRecording}>
                <Square size={15} /> Parar e configurar transcrição
              </button>
            </>
          ) : (
            <>
              <p className="text-sm font-medium text-main">Grave direto do navegador e transcreva em seguida</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button type="button" className="btn-primary" onClick={() => void startQuickRecording()}>
                  <Mic size={15} /> Gravar agora
                </button>
                <Link href="/recorder" className="btn-secondary">Abrir gravador completo</Link>
              </div>
            </>
          )}
        </div>
      )}

      {error && <p className="mt-3 text-sm text-danger-text">{error}</p>}
    </div>
  );
}
