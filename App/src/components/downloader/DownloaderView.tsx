"use client";

import { Download, ExternalLink, Film, Loader2, Music, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { DOWNLOADS_CHANGED_EVENT } from "@/lib/constants";
import type { DownloadJobDTO } from "@/lib/dto";
import { formatDuration, formatExpiresIn } from "@/lib/time";
import { PLATFORM_LABEL } from "@/lib/url";

type Analysis = {
  url: string;
  platform: keyof typeof PLATFORM_LABEL;
  title: string;
  durationSec: number | null;
  thumbnailUrl: string | null;
  formats: { format: "MP4" | "MP3"; quality: string; hasAudio: boolean; estimatedSizeBytes?: number }[];
};

const QUALITY_LABEL: Record<string, string> = { "1440p": "1440p (2K)", "2160p": "2160p (4K)", audio: "MP3 alta qualidade" };
const STATUS_LABEL: Record<DownloadJobDTO["status"], string> = {
  QUEUED: "Na fila",
  PROCESSING: "Baixando",
  COMPLETED: "Pronto",
  ERROR: "Erro",
  EXPIRED: "Expirado",
};

const notifyChanged = () => window.dispatchEvent(new Event(DOWNLOADS_CHANGED_EVENT));

function formatBytes(bytes: number | null | undefined): string {
  if (!bytes) return "";
  const units = ["B", "KB", "MB", "GB"];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

export function DownloaderView({ initialFormat }: { initialFormat: "MP4" | "MP3" }) {
  const [url, setUrl] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [tab, setTab] = useState<"MP4" | "MP3">(initialFormat);
  const [quality, setQuality] = useState<string>(initialFormat === "MP3" ? "audio" : "720p");
  const [busy, setBusy] = useState<"analyze" | "create" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [jobs, setJobs] = useState<DownloadJobDTO[]>([]);

  const loadJobs = useCallback(async () => {
    try {
      setJobs(await apiFetch<DownloadJobDTO[]>("/api/downloads"));
    } catch {
      /* lista é atualizada na próxima consulta */
    }
  }, []);

  const hasActive = jobs.some((j) => j.status === "QUEUED" || j.status === "PROCESSING");
  useEffect(() => {
    const first = setTimeout(loadJobs, 0);
    const interval = setInterval(loadJobs, hasActive ? 2000 : 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, [loadJobs, hasActive]);

  const analyze = async () => {
    if (!url.trim()) return;
    setBusy("analyze");
    setError(null);
    setAnalysis(null);
    try {
      const data = await apiFetch<Analysis>("/api/downloads/analyze", { method: "POST", body: JSON.stringify({ url: url.trim() }) });
      setAnalysis(data);
      const mp4 = data.formats.filter((f) => f.format === "MP4").map((f) => f.quality);
      if (tab === "MP4" && !mp4.includes(quality)) setQuality(mp4.includes("720p") ? "720p" : (mp4.at(-1) ?? "360p"));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const start = async () => {
    if (!analysis) return;
    setBusy("create");
    setError(null);
    try {
      const job = await apiFetch<DownloadJobDTO>("/api/downloads", {
        method: "POST",
        body: JSON.stringify({ url: analysis.url, format: tab, quality: tab === "MP3" ? "audio" : quality }),
      });
      setJobs((prev) => [job, ...prev]);
      notifyChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const remove = async (id: string) => {
    try {
      await apiFetch<void>(`/api/downloads/${id}`, { method: "DELETE" });
      setJobs((prev) => prev.filter((j) => j.id !== id));
      notifyChanged();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const options = analysis?.formats.filter((f) => f.format === tab) ?? [];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-8 py-8">
      <header>
        <h1 className="text-2xl font-semibold">Downloader de mídia</h1>
        <p className="mt-1 text-sm text-slate-500">
          Baixe vídeos (MP4 de 360p a 4K) e áudios (MP3) do YouTube, X (Twitter), TikTok e Instagram. Os arquivos ficam
          disponíveis por 7 dias na Lista de Downloads.
        </p>
      </header>

      <form
        className="card flex gap-2 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void analyze();
        }}
      >
        <input
          className="input"
          type="url"
          placeholder="Cole o link do vídeo (YouTube, X, TikTok ou Instagram)"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          aria-label="URL da mídia"
        />
        <button type="submit" className="btn-primary shrink-0" disabled={!url.trim() || busy !== null}>
          {busy === "analyze" ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />} Analisar
        </button>
      </form>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {analysis && (
        <section className="card flex flex-col gap-5 p-4 md:flex-row">
          <div className="md:w-64 md:shrink-0">
            {analysis.thumbnailUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- thumbnail externa de domínio variável
              <img src={analysis.thumbnailUrl} alt="" className="aspect-video w-full rounded-lg bg-slate-100 object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="flex aspect-video w-full items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                <Film size={28} />
              </div>
            )}
            <p className="mt-2 line-clamp-2 text-sm font-medium">{analysis.title}</p>
            <p className="text-xs text-slate-500">
              {PLATFORM_LABEL[analysis.platform]} · {formatDuration(analysis.durationSec)}
            </p>
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-3 inline-flex rounded-lg border border-slate-200 p-0.5">
              {(["MP4", "MP3"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    setTab(f);
                    setQuality(f === "MP3" ? "audio" : "720p");
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm ${tab === f ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}
                >
                  {f === "MP4" ? <Film size={14} /> : <Music size={14} />} {f === "MP4" ? "Vídeo MP4" : "Áudio MP3"}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {options.map((o) => (
                <button
                  key={o.quality}
                  type="button"
                  onClick={() => setQuality(o.quality)}
                  className={`rounded-lg border px-3 py-2 text-left text-sm ${
                    quality === o.quality ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <span className="block font-medium">{QUALITY_LABEL[o.quality] ?? o.quality}</span>
                  <span className="text-xs text-slate-500">
                    {o.format === "MP4" ? "com áudio" : "melhor qualidade"}
                    {o.estimatedSizeBytes ? ` · ~${formatBytes(o.estimatedSizeBytes)}` : ""}
                  </span>
                </button>
              ))}
            </div>

            <button type="button" className="btn-primary mt-4" onClick={() => void start()} disabled={busy !== null}>
              {busy === "create" ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} Baixar
            </button>
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-base font-semibold">Downloads recentes</h2>
        <div className="card divide-y divide-slate-100">
          {jobs.length === 0 && <p className="px-4 py-8 text-center text-sm text-slate-400">Nenhum download nos últimos 7 dias.</p>}
          {jobs.map((j) => (
            <div key={j.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{j.title ?? j.url}</p>
                <p className="text-xs text-slate-500">
                  {j.format} · {QUALITY_LABEL[j.quality] ?? j.quality} · {STATUS_LABEL[j.status]}
                  {j.fileSizeBytes ? ` · ${formatBytes(j.fileSizeBytes)}` : ""}
                  {j.status !== "EXPIRED" && ` · ${formatExpiresIn(j.expiresInHours)}`}
                </p>
                {(j.status === "PROCESSING" || j.status === "QUEUED") && (
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full bg-brand-500 transition-all" style={{ width: `${Math.max(3, j.progress)}%` }} />
                  </div>
                )}
                {j.status === "ERROR" && j.errorMessage && <p className="mt-1 text-xs text-red-600">{j.errorMessage}</p>}
              </div>
              {j.downloadUrl && (
                <a href={j.downloadUrl} className="btn-secondary px-2 py-1.5 text-xs">
                  <ExternalLink size={14} /> Baixar
                </a>
              )}
              {j.status !== "QUEUED" && j.status !== "PROCESSING" && (
                <button type="button" className="btn-ghost p-1.5 text-slate-400 hover:text-red-600" onClick={() => void remove(j.id)} aria-label="Remover download">
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
