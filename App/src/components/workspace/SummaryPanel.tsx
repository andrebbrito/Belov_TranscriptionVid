"use client";

import { Check, Copy, RefreshCw, Sparkles } from "lucide-react";
import { useState } from "react";
import { useWorkspace } from "@/components/workspace/Workspace";
import { apiFetch } from "@/lib/api-client";
import type { SummaryContent, SummaryDTO, SummaryStyle } from "@/lib/dto";

const STYLES: { value: SummaryStyle; label: string }[] = [
  { value: "SIMPLE", label: "Visão geral simples" },
  { value: "BY_SPEAKER", label: "Por falante" },
  { value: "BY_FILE_TYPE", label: "Por tipo de arquivo" },
];

/** Converte o resumo em texto simples (para copiar). */
export function summaryToText(content: SummaryContent): string {
  const block = (title: string, items: string[]) => (items.length ? `${title}\n${items.map((i) => `• ${i}`).join("\n")}` : "");
  return [
    block("Tópicos", content.topics),
    ...(content.sections ?? []).map((s) => block(s.title, s.bullets)),
    block("Pontos-chave", content.keyPoints),
    block("Próximos passos", content.nextSteps),
  ]
    .filter(Boolean)
    .join("\n\n");
}

function Block({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">{title}</p>
      <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** Painel "Summarize the transcript": seletor de estrutura, geração/regeneração e cópia. */
export function SummaryPanel({ initialSummaries }: { initialSummaries: SummaryDTO[] }) {
  const { mediaId, notifySummaryAvailable } = useWorkspace();
  const [summaries, setSummaries] = useState(initialSummaries);
  const [style, setStyle] = useState<SummaryStyle>(initialSummaries[0]?.style ?? "SIMPLE");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const current = summaries.find((s) => s.style === style) ?? null;

  const generate = async () => {
    setBusy(true);
    setError(null);
    try {
      const created = await apiFetch<SummaryDTO>(`/api/media/${mediaId}/summary`, {
        method: "POST",
        body: JSON.stringify({ style }),
      });
      setSummaries((prev) => [created, ...prev.filter((s) => s.style !== created.style)]);
      notifySummaryAvailable();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!current) return;
    try {
      await navigator.clipboard.writeText(summaryToText(current.content));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Não foi possível copiar para a área de transferência.");
    }
  };

  return (
    <section className="card p-4">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles size={16} className="text-brand-600" />
        <h2 className="text-sm font-semibold">Resumo da transcrição</h2>
        {current && (
          <button type="button" className="btn-ghost ml-auto p-1.5" onClick={() => void copy()} aria-label="Copiar resumo" title="Copiar resumo">
            {copied ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
          </button>
        )}
      </div>

      <div className="flex gap-2">
        <select className="input py-1.5" value={style} onChange={(e) => setStyle(e.target.value as SummaryStyle)} aria-label="Estrutura do resumo">
          {STYLES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <button type="button" className="btn-primary shrink-0 py-1.5" onClick={() => void generate()} disabled={busy}>
          {current ? <RefreshCw size={15} className={busy ? "animate-spin" : ""} /> : <Sparkles size={15} />}
          {busy ? "Gerando..." : current ? "Regenerar" : "Gerar"}
        </button>
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {current ? (
        <div className="mt-4 max-h-[50vh] space-y-4 overflow-y-auto pr-1">
          <Block title="Tópicos" items={current.content.topics} />
          {current.content.sections?.map((s) => <Block key={s.title} title={s.title} items={s.bullets} />)}
          <Block title="Pontos-chave" items={current.content.keyPoints} />
          <Block title="Próximos passos" items={current.content.nextSteps} />
          <p className="text-[11px] text-slate-400">
            Gerado por {current.provider}
            {current.model && current.model !== current.provider ? ` (${current.model})` : ""}
          </p>
        </div>
      ) : (
        !busy && <p className="mt-3 text-sm text-slate-400">Escolha a estrutura e gere um resumo com tópicos, pontos-chave e próximos passos.</p>
      )}
    </section>
  );
}
