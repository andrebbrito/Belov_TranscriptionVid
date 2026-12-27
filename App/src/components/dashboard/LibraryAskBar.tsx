"use client";

import { Loader2, Send, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { formatTimestamp } from "@/lib/time";

type LibraryAnswer = {
  answer: string;
  sources: { mediaFileId: string; segmentId: string; startMs: number; mediaTitle: string; excerpt: string }[];
};

/** Barra "Use suas gravações com IA": perguntas sobre toda a biblioteca de transcrições. */
export function LibraryAskBar() {
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<LibraryAnswer | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ask = async () => {
    const q = question.trim();
    if (!q || busy) return;
    setBusy(true);
    setError(null);
    try {
      setResult(await apiFetch<LibraryAnswer>("/api/library/ask", { method: "POST", body: JSON.stringify({ question: q }) }));
    } catch (err) {
      setError((err as Error).message);
      setResult(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4">
      <form
        className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-2.5 text-white"
        onSubmit={(e) => {
          e.preventDefault();
          void ask();
        }}
      >
        <Sparkles size={18} className="shrink-0" />
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={2000}
          placeholder="Use suas gravações com IA — pergunte algo sobre suas transcrições"
          className="flex-1 bg-transparent text-sm placeholder:text-white/80 outline-none"
          aria-label="Pergunta sobre a biblioteca"
        />
        <button
          type="submit"
          disabled={!question.trim() || busy}
          className="inline-flex items-center gap-1 rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/30 disabled:opacity-50"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Perguntar
        </button>
      </form>

      {(result || error) && (
        <div className="card relative mt-3 px-4 py-3">
          <button
            type="button"
            className="btn-ghost absolute top-2 right-2 p-1"
            aria-label="Fechar resposta"
            onClick={() => {
              setResult(null);
              setError(null);
            }}
          >
            <X size={15} />
          </button>
          {error && <p className="text-sm text-red-600">{error}</p>}
          {result && (
            <>
              <p className="pr-8 text-sm whitespace-pre-wrap text-slate-800">{result.answer}</p>
              {result.sources.length > 0 && (
                <div className="mt-3 border-t border-slate-100 pt-2">
                  <p className="label">Fontes</p>
                  <ul className="space-y-1">
                    {result.sources.map((s, i) => (
                      <li key={s.segmentId} className="text-sm">
                        <Link
                          href={`/files/${s.mediaFileId}?t=${s.startMs}`}
                          className="font-medium text-brand-600 hover:underline"
                        >
                          [S{i + 1}] {s.mediaTitle} · {formatTimestamp(s.startMs)}
                        </Link>
                        <span className="ml-2 text-slate-500">“{s.excerpt}”</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
