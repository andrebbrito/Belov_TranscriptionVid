"use client";

import { Mic, Pause, Play, RotateCcw, Square, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { TagPill } from "@/components/ui/TagPill";
import { apiFetch } from "@/lib/api-client";
import { LANGUAGES } from "@/lib/constants";
import type { CollectionDTO, MediaFileDTO, TagDTO } from "@/lib/dto";
import { formatDuration } from "@/lib/time";

type RecorderState = "idle" | "recording" | "paused" | "recorded";

type Props = {
  collections: CollectionDTO[];
  tags: TagDTO[];
  onUploaded?: (media: MediaFileDTO) => void;
};

/** Gravador ao vivo via MediaRecorder + Web Audio API com medidor de nível, cronômetro e envio para transcrição. */
export function Recorder({ collections, tags, onUploaded }: Props) {
  const router = useRouter();
  const [state, setState] = useState<RecorderState>("idle");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [level, setLevel] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState("pt");
  const [translateTo, setTranslateTo] = useState("");
  const [diarization, setDiarization] = useState(true);
  const [collectionId, setCollectionId] = useState("");
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  function stopMeter() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setLevel(0);
  }

  function stopTimer() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function releaseStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }

  useEffect(() => {
    return () => {
      stopTimer();
      stopMeter();
      releaseStream();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function startMeter(stream: MediaStream) {
    try {
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      audioCtxRef.current = ctx;

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        setLevel(Math.min(100, Math.round(rms * 260)));
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // Ambientes sem Web Audio API continuam gravando normalmente
    }
  }

  async function startRecording() {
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

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setRecordedBlob(blob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        if (!title.trim()) {
          const now = new Date();
          setTitle(`Gravação ${now.toLocaleDateString("pt-BR")} ${now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`);
        }
        setState("recorded");
        stopTimer();
        stopMeter();
        releaseStream();
      };

      recorder.start(250);
      setElapsedSec(0);
      setRecordedBlob(null);
      setState("recording");
      startMeter(stream);
      timerRef.current = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    } catch (err) {
      setError(`Não foi possível acessar o microfone: ${(err as Error).message}`);
      releaseStream();
    }
  }

  function pauseOrResume() {
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (state === "recording") {
      rec.pause();
      stopTimer();
      setState("paused");
    } else if (state === "paused") {
      rec.resume();
      timerRef.current = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
      setState("recording");
    }
  }

  function stopRecording() {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stop();
    }
  }

  function resetRecording() {
    setRecordedBlob(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setElapsedSec(0);
    setError(null);
    setState("idle");
  }

  const toggleTag = (id: string) =>
    setTagIds((cur) => (cur.includes(id) ? cur.filter((t) => t !== id) : [...cur, id]));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!recordedBlob) return;
    setSubmitting(true);
    setError(null);
    try {
      const file = new File([recordedBlob], `gravacao-${Date.now()}.webm`, {
        type: recordedBlob.type || "audio/webm",
      });
      const form = new FormData();
      form.append("file", file);
      form.append(
        "settings",
        JSON.stringify({
          title: title.trim() || "Gravação de áudio",
          sourceType: "RECORDING",
          language,
          translateTo: translateTo || null,
          diarization,
          collectionId: collectionId || null,
          tagIds,
        }),
      );
      const media = await apiFetch<MediaFileDTO>("/api/media/upload", { method: "POST", body: form });
      if (onUploaded) {
        onUploaded(media);
      } else {
        router.push(`/files/${media.id}`);
        router.refresh();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <div
            className={`flex h-20 w-20 items-center justify-center rounded-full transition-colors ${
              state === "recording"
                ? "bg-red-100 text-red-600 ring-4 ring-red-200"
                : state === "paused"
                  ? "bg-amber-100 text-amber-600"
                  : "bg-brand-50 text-brand-600"
            }`}
          >
            <Mic size={34} />
          </div>

          <div className="font-mono text-3xl font-semibold tracking-tight text-slate-900">
            {formatDuration(elapsedSec)}
          </div>

          {/* Medidor de nível de áudio */}
          <div className="h-2.5 w-full max-w-md overflow-hidden rounded-full bg-slate-100" aria-label="Nível do microfone">
            <div
              className="h-full rounded-full bg-brand-600 transition-all duration-75"
              style={{ width: `${state === "recording" ? Math.max(4, level) : 0}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {state === "idle" && (
              <button type="button" className="btn-primary" onClick={() => void startRecording()}>
                <Mic size={16} /> Iniciar gravação
              </button>
            )}

            {(state === "recording" || state === "paused") && (
              <>
                <button type="button" className="btn-secondary" onClick={pauseOrResume}>
                  {state === "recording" ? <Pause size={16} /> : <Play size={16} />}
                  {state === "recording" ? "Pausar" : "Retomar"}
                </button>
                <button type="button" className="btn bg-red-600 text-white hover:bg-red-700" onClick={stopRecording}>
                  <Square size={15} /> Parar gravação
                </button>
              </>
            )}

            {state === "recorded" && (
              <button type="button" className="btn-secondary" onClick={resetRecording}>
                <RotateCcw size={15} /> Gravar novamente
              </button>
            )}
          </div>

          {previewUrl && state === "recorded" && (
            <audio controls src={previewUrl} className="mt-2 w-full max-w-md" />
          )}
        </div>
      </div>

      <form onSubmit={submit} className="card space-y-4 p-6">
        <h2 className="text-base font-semibold">Configurações de transcrição</h2>

        <div>
          <label className="label" htmlFor="rec-title">Título da gravação</label>
          <input
            id="rec-title"
            className="input"
            placeholder="Ex.: Reunião semanal de alinhamento"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            required={state === "recorded"}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="rec-lang">Idioma falado</label>
            <select id="rec-lang" className="input" value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="auto">Detectar automaticamente</option>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="rec-translate">Tradução opcional</label>
            <select id="rec-translate" className="input" value={translateTo} onChange={(e) => setTranslateTo(e.target.value)}>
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
          <label className="label" htmlFor="rec-collection">Coleção</label>
          <select id="rec-collection" className="input" value={collectionId} onChange={(e) => setCollectionId(e.target.value)}>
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

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            className="btn-primary"
            disabled={!recordedBlob || submitting}
          >
            <Upload size={16} />
            {submitting ? "Enviando..." : "Salvar e transcrever"}
          </button>
        </div>
      </form>
    </div>
  );
}
