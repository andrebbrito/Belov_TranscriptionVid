"use client";

import { Link2, Mic, Square, Upload } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PendingSource } from "@/components/media/TranscriptionSettingsModal";
import { SUPPORTED_MEDIA_EXTENSIONS } from "@/lib/constants";
import { formatDuration } from "@/lib/time";
import { PLATFORM_LABEL, detectPlatform, fileBaseName, fileExtension } from "@/lib/url";

export type IngestTab = "upload" | "link" | "mic";

const TABS: { id: IngestTab; label: string; icon: typeof Upload }[] = [
  { id: "upload", label: "Upload", icon: Upload },
  { id: "link", label: "Link", icon: Link2 },
  { id: "mic", label: "Microfone", icon: Mic },
];

type Props = { tab: IngestTab; onTabChange: (tab: IngestTab) => void; onSourceReady: (source: PendingSource) => void };

/** Dropzone com abas Upload / Link / Microfone (com gravação rápida inline). */
export function MediaIngest({ tab, onTabChange, onSourceReady }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [url, setUrl] = useState("");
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
      setError(`Formato não suportado (${ext || "sem extensão"}). Use: ${SUPPORTED_MEDIA_EXTENSIONS.join(", ")}.`);
      return;
    }
    setError(null);
    onSourceReady({ sourceType: "UPLOAD", title: fileBaseName(file.name), originalName: file.name, file });
  }

  function handleUrl(e: React.FormEvent) {
    e.preventDefault();
    const platform = detectPlatform(url);
    if (!platform) {
      setError("Link não suportado. Use URLs do YouTube, X (Twitter), TikTok ou Instagram.");
      return;
    }
    setError(null);
    onSourceReady({ sourceType: "URL", title: `Mídia de ${PLATFORM_LABEL[platform]}`, sourceUrl: url.trim() });
    setUrl("");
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
            className={`btn px-3 py-1.5 ${tab === id ? "bg-brand-50 text-brand-700" : "text-slate-500 hover:bg-slate-50"}`}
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
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
            dragging ? "border-brand-500 bg-brand-50" : "border-brand-200 bg-brand-50/40 hover:border-brand-500"
          }`}
        >
          <Upload className="mb-2 text-brand-600" size={28} />
          <p className="text-sm font-medium">Arraste e solte seu arquivo de áudio ou vídeo aqui</p>
          <p className="mt-1 text-xs text-slate-500">ou clique para selecionar · {SUPPORTED_MEDIA_EXTENSIONS.join(" ")}</p>
          <input
            ref={inputRef}
            type="file"
            hidden
            accept={SUPPORTED_MEDIA_EXTENSIONS.join(",")}
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      )}

      {tab === "link" && (
        <form onSubmit={handleUrl} className="flex flex-col gap-3 rounded-xl border-2 border-dashed border-brand-200 bg-brand-50/40 px-6 py-8">
          <p className="text-center text-sm font-medium">Cole o link do YouTube, X (Twitter), TikTok ou Instagram</p>
          <div className="flex gap-2">
            <input
              className="input"
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
            <button type="submit" className="btn-primary shrink-0">Continuar</button>
          </div>
        </form>
      )}

      {tab === "mic" && (
        <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-brand-200 bg-brand-50/40 px-6 py-8 text-center">
          <Mic className={recording ? "animate-pulse text-red-600" : "text-brand-600"} size={28} />
          {recording ? (
            <>
              <p className="font-mono text-lg font-semibold text-red-600">{formatDuration(elapsedSec)}</p>
              <button type="button" className="btn bg-red-600 text-white hover:bg-red-700" onClick={stopQuickRecording}>
                <Square size={15} /> Parar e configurar transcrição
              </button>
            </>
          ) : (
            <>
              <p className="text-sm font-medium">Grave direto do navegador e transcreva em seguida</p>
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

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  );
}
