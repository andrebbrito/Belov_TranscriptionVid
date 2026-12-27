"use client";

import { Check, Copy, MessageSquare, Pin, PinOff, RefreshCw, Send } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { useWorkspace } from "@/components/workspace/Workspace";
import { apiFetch } from "@/lib/api-client";
import type { ChatMessageDTO } from "@/lib/dto";
import { formatTimestamp } from "@/lib/time";

/** Renderiza citações `[#n]` / `[#n MM:SS]` como botões que posicionam o player no trecho. */
function AnswerText({ text }: { text: string }) {
  const { segments, durationMs, seekTo, highlightSegment } = useWorkspace();
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(/\[#(\d+)(?:\s+[\d:]+)?\]/g)) {
    const seg = segments.find((s) => s.index === Number(m[1]));
    parts.push(text.slice(last, m.index));
    parts.push(
      seg ? (
        <button
          key={`${m.index}-${m[1]}`}
          type="button"
          className="mx-0.5 rounded bg-brand-50 px-1 font-mono text-[11px] text-brand-700 hover:bg-brand-100"
          onClick={() => {
            seekTo(seg.startMs);
            highlightSegment(seg.id);
          }}
        >
          {formatTimestamp(seg.startMs, durationMs)}
        </button>
      ) : (
        m[0]
      ),
    );
    last = (m.index ?? 0) + m[0].length;
  }
  parts.push(text.slice(last));
  return (
    <p className="text-sm whitespace-pre-wrap text-slate-800">
      {parts.map((p, i) => (
        <Fragment key={i}>{p}</Fragment>
      ))}
    </p>
  );
}

/** Chat com IA sobre a transcrição atual: histórico, Copiar, Regenerar e Fixar ao texto original. */
export function ChatPanel({ initialMessages }: { initialMessages: ChatMessageDTO[] }) {
  const { mediaId, segments, durationMs, seekTo, highlightSegment } = useWorkspace();
  const [messages, setMessages] = useState(initialMessages);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const replace = (msg: ChatMessageDTO) => setMessages((prev) => prev.map((m) => (m.id === msg.id ? msg : m)));

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const ask = () => {
    const q = question.trim();
    if (!q || busy) return;
    void run("ask", async () => {
      const res = await apiFetch<{ user: ChatMessageDTO; assistant: ChatMessageDTO }>(`/api/media/${mediaId}/chat`, {
        method: "POST",
        body: JSON.stringify({ question: q }),
      });
      setMessages((prev) => [...prev, res.user, res.assistant]);
      setQuestion("");
    });
  };

  const regenerate = (msg: ChatMessageDTO) =>
    run(`regen-${msg.id}`, async () => {
      replace(await apiFetch<ChatMessageDTO>(`/api/media/${mediaId}/chat/${msg.id}/regenerate`, { method: "POST" }));
    });

  const togglePin = (msg: ChatMessageDTO) =>
    run(`pin-${msg.id}`, async () => {
      const updated = await apiFetch<ChatMessageDTO>(`/api/media/${mediaId}/chat/${msg.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isPinned: !msg.isPinned }),
      });
      replace(updated);
      const seg = segments.find((s) => s.id === updated.pinnedSegmentId);
      if (updated.isPinned && seg) {
        seekTo(seg.startMs);
        highlightSegment(seg.id);
      }
    });

  const copy = async (msg: ChatMessageDTO) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setError("Não foi possível copiar para a área de transferência.");
    }
  };

  return (
    <section className="card mt-6 overflow-hidden">
      <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
        <MessageSquare size={16} className="text-brand-600" />
        <h2 className="text-sm font-semibold">Chat com IA</h2>
        <span className="text-xs text-slate-400">Respostas baseadas somente nesta transcrição</span>
      </div>

      <div ref={listRef} className="max-h-[45vh] space-y-3 overflow-y-auto px-4 py-3">
        {messages.length === 0 && (
          <p className="py-6 text-center text-sm text-slate-400">
            Pergunte sobre decisões, nomes, datas ou qualquer assunto tratado na gravação.
          </p>
        )}
        {messages.map((msg) =>
          msg.role === "USER" ? (
            <div key={msg.id} className="flex justify-end">
              <p className="max-w-[80%] rounded-2xl rounded-br-sm bg-brand-600 px-3 py-2 text-sm whitespace-pre-wrap text-white">
                {msg.content}
              </p>
            </div>
          ) : (
            <div key={msg.id} className={`rounded-xl border px-3 py-2 ${msg.isPinned ? "border-amber-200 bg-amber-50/60" : "border-slate-100 bg-slate-50"}`}>
              <AnswerText text={msg.content} />
              <div className="mt-2 flex flex-wrap items-center gap-1 text-xs">
                <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => void copy(msg)}>
                  {copiedId === msg.id ? <Check size={13} /> : <Copy size={13} />} Copiar
                </button>
                <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => void regenerate(msg)} disabled={busy !== null}>
                  <RefreshCw size={13} className={busy === `regen-${msg.id}` ? "animate-spin" : ""} /> Regenerar
                </button>
                <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => void togglePin(msg)} disabled={busy !== null}>
                  {msg.isPinned ? <PinOff size={13} /> : <Pin size={13} />} {msg.isPinned ? "Desafixar" : "Fixar ao texto original"}
                </button>
                {msg.isPinned &&
                  (() => {
                    const seg = segments.find((s) => s.id === msg.pinnedSegmentId);
                    return seg ? (
                      <button
                        type="button"
                        className="ml-auto rounded bg-amber-100 px-2 py-1 font-mono text-[11px] text-amber-800 hover:bg-amber-200"
                        onClick={() => {
                          seekTo(seg.startMs);
                          highlightSegment(seg.id);
                        }}
                      >
                        Fixado em {formatTimestamp(seg.startMs, durationMs)}
                      </button>
                    ) : null;
                  })()}
              </div>
            </div>
          ),
        )}
        {busy === "ask" && <p className="text-sm text-slate-400">A IA está analisando a transcrição...</p>}
      </div>

      {error && <p className="mx-4 mb-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <form
        className="sticky bottom-0 flex gap-2 border-t border-slate-100 bg-white px-4 py-3"
        onSubmit={(e) => {
          e.preventDefault();
          ask();
        }}
      >
        <input
          className="input"
          placeholder="Faça perguntas à IA sobre a transcrição"
          value={question}
          maxLength={2000}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button type="submit" className="btn-primary shrink-0" disabled={!question.trim() || busy !== null}>
          <Send size={15} /> Perguntar
        </button>
      </form>
    </section>
  );
}
