"use client";

import { ChevronDown, Download, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { DOWNLOADS_CHANGED_EVENT } from "@/lib/constants";
import type { DownloadJobDTO } from "@/lib/dto";
import { formatExpiresIn } from "@/lib/time";

const STATUS_LABEL: Record<DownloadJobDTO["status"], string> = {
  QUEUED: "Na fila",
  PROCESSING: "Baixando",
  COMPLETED: "Pronto",
  ERROR: "Erro",
  EXPIRED: "Expirado",
};

/** Widget flutuante (canto inferior direito) com a Lista de Downloads recentes (retenção de 7 dias). */
export function DownloadsWidget() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<DownloadJobDTO[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await apiFetch<DownloadJobDTO[]>("/api/downloads"));
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  const active = items.some((d) => d.status === "QUEUED" || d.status === "PROCESSING");

  useEffect(() => {
    const first = setTimeout(load, 0);
    // Tempo real enquanto houver downloads em andamento; consulta espaçada no restante do tempo.
    const interval = setInterval(load, active ? 3000 : 60_000);
    const onChanged = () => void load();
    window.addEventListener(DOWNLOADS_CHANGED_EVENT, onChanged);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
      window.removeEventListener(DOWNLOADS_CHANGED_EVENT, onChanged);
    };
  }, [load, active]);

  return (
    <div className="fixed right-5 bottom-5 z-40 w-80">
      {open && (
        <div className="card mb-2 overflow-hidden shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-semibold">Lista de Downloads</p>
            <span className="text-[11px] text-slate-400">Disponíveis por 7 dias</span>
          </div>
          <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
            {error && <li className="px-4 py-3 text-sm text-red-600">{error}</li>}
            {!error && items.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-slate-400">
                Nenhum download recente.
                <Link href="/downloader" className="mt-2 block font-medium text-brand-600 hover:underline">
                  Abrir Downloader de mídia
                </Link>
              </li>
            )}
            {items.map((d) => (
              <li key={d.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{d.title ?? d.url}</p>
                  <p className="text-[11px] text-slate-500">
                    {d.format} · {d.quality} · {STATUS_LABEL[d.status]}
                    {d.status === "PROCESSING" && ` ${d.progress}%`}
                    {d.status !== "EXPIRED" && ` · ${formatExpiresIn(d.expiresInHours)}`}
                  </p>
                  {(d.status === "PROCESSING" || d.status === "QUEUED") && (
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full bg-brand-500 transition-all" style={{ width: `${Math.max(3, d.progress)}%` }} />
                    </div>
                  )}
                </div>
                {d.downloadUrl && (
                  <a href={d.downloadUrl} className="btn-ghost p-1.5" aria-label="Baixar novamente">
                    <ExternalLink size={15} />
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) void load();
        }}
        className="btn-primary ml-auto flex shadow-lg"
        aria-expanded={open}
      >
        <Download size={16} />
        Downloads{items.length > 0 && ` (${items.length})`}
        {active && <span className="h-2 w-2 animate-pulse rounded-full bg-white" aria-label="Download em andamento" />}
        <ChevronDown size={16} className={`transition-transform ${open ? "" : "rotate-180"}`} />
      </button>
    </div>
  );
}
