"use client";

import { Download, FileDown } from "lucide-react";
import { useState } from "react";
import { Modal } from "@/components/ui/Modal";

type Format = "docx" | "txt" | "md" | "pdf" | "srt" | "vtt" | "xml" | "fcpxml";

const FORMATS: { value: Format; label: string; hint: string; disabled?: boolean }[] = [
  { value: "docx", label: "Word", hint: ".docx" },
  { value: "pdf", label: "PDF", hint: ".pdf" },
  { value: "txt", label: "Texto", hint: ".txt" },
  { value: "md", label: "Markdown", hint: ".md" },
  { value: "srt", label: "Legenda SRT", hint: ".srt" },
  { value: "vtt", label: "Legenda WebVTT", hint: ".vtt" },
  { value: "xml", label: "XML", hint: "em breve", disabled: true },
  { value: "fcpxml", label: "Final Cut", hint: "em breve", disabled: true },
];

type Props = {
  open: boolean;
  onClose: () => void;
  mediaId: string;
  hasTranslation: boolean;
  hasSummary: boolean;
  hasMediaFile: boolean;
};

/** Extrai o nome do arquivo de `Content-Disposition` (prioriza `filename*` UTF-8). */
export function fileNameFromDisposition(header: string | null, fallback: string): string {
  if (!header) return fallback;
  const star = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (star) {
    try {
      return decodeURIComponent(star[1]);
    } catch {
      /* usa o próximo formato */
    }
  }
  const plain = /filename="([^"]+)"/i.exec(header);
  return plain?.[1] ?? fallback;
}

export function ExportModal({ open, onClose, mediaId, hasTranslation, hasSummary, hasMediaFile }: Props) {
  const [format, setFormat] = useState<Format>("docx");
  const [includeTimestamps, setIncludeTimestamps] = useState(true);
  const [includeSpeakers, setIncludeSpeakers] = useState(true);
  const [includeSummary, setIncludeSummary] = useState(false);
  const [useTranslation, setUseTranslation] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSubtitle = format === "srt" || format === "vtt";

  const doExport = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/media/${mediaId}/export`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format,
          includeTimestamps,
          includeSpeakers,
          includeSummary: includeSummary && hasSummary,
          useTranslation: useTranslation && hasTranslation,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        throw new Error(body?.error?.message ?? `Erro HTTP ${res.status}`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileNameFromDisposition(res.headers.get("Content-Disposition"), `transcricao.${format}`);
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const check = (label: string, value: boolean, set: (v: boolean) => void, disabled?: boolean, hint?: string) => (
    <label className={`flex items-center gap-2 text-sm ${disabled ? "text-slate-400" : "text-slate-700"}`}>
      <input type="checkbox" checked={value && !disabled} disabled={disabled} onChange={(e) => set(e.target.checked)} />
      {label}
      {hint && <span className="text-xs text-slate-400">({hint})</span>}
    </label>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Exportar transcrição"
      size="lg"
      footer={
        <>
          {hasMediaFile && (
            <a href={`/api/media/${mediaId}/file`} className="btn-secondary mr-auto">
              <FileDown size={16} /> Baixar mídia original
            </a>
          )}
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn-primary" onClick={() => void doExport()} disabled={busy}>
            <Download size={16} /> {busy ? "Gerando..." : "Exportar"}
          </button>
        </>
      }
    >
      <p className="label">Formato</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {FORMATS.map((f) => (
          <button
            key={f.value}
            type="button"
            disabled={f.disabled}
            onClick={() => setFormat(f.value)}
            className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              format === f.value ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200 hover:bg-slate-50"
            }`}
          >
            <span className="block font-medium">{f.label}</span>
            <span className="text-xs text-slate-500">{f.hint}</span>
          </button>
        ))}
      </div>

      <p className="label mt-5">Opções</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {check("Marcadores de Tempo", includeTimestamps, setIncludeTimestamps, isSubtitle, isSubtitle ? "sempre em legendas" : undefined)}
        {check("ID do Falante", includeSpeakers, setIncludeSpeakers)}
        {check("Resumo da IA", includeSummary, setIncludeSummary, !hasSummary || isSubtitle, !hasSummary ? "gere um resumo primeiro" : undefined)}
        {check("Versão Traduzida", useTranslation, setUseTranslation, !hasTranslation, !hasTranslation ? "sem tradução" : undefined)}
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    </Modal>
  );
}
