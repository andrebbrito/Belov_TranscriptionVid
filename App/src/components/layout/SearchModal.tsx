"use client";

import { FileAudio, Search } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { apiFetch } from "@/lib/api-client";
import type { MediaFileDTO, Paginated } from "@/lib/dto";

/** Modal de Pesquisa Global (Ctrl+K): busca por título, nome original e texto das transcrições. */
export function SearchModal({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MediaFileDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);

  function onChange(value: string) {
    setQuery(value);
    if (timer.current) clearTimeout(timer.current);
    const term = value.trim();
    if (!term) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    timer.current = setTimeout(async () => {
      const current = ++seq.current;
      try {
        const data = await apiFetch<Paginated<MediaFileDTO>>(`/api/media?q=${encodeURIComponent(term)}&pageSize=8`);
        if (current === seq.current) {
          setResults(data.items);
          setError(null);
        }
      } catch (err) {
        if (current === seq.current) setError((err as Error).message);
      } finally {
        if (current === seq.current) setLoading(false);
      }
    }, 250);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[var(--backdrop)] p-4 pt-[12vh]"
      onMouseDown={onClose}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pesquisa global"
        className="card w-full max-w-xl shadow-elevated"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <Search size={18} className="text-muted" />
          <input
            autoFocus
            value={query}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Pesquisar arquivos e transcrições..."
            className="flex-1 bg-transparent text-sm text-main placeholder:text-muted outline-none"
          />
          <kbd className="rounded border border-border bg-bg px-1.5 text-[10px] text-muted">ESC</kbd>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {!query.trim() && <p className="px-3 py-6 text-center text-sm text-muted">Digite para pesquisar na biblioteca.</p>}
          {query.trim() && loading && <p className="px-3 py-6 text-center text-sm text-muted">Pesquisando...</p>}
          {error && <p className="px-3 py-2 text-sm text-danger-text">{error}</p>}
          {query.trim() && !loading && !error && results.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-muted">Nenhum resultado para “{query.trim()}”.</p>
          )}
          {!loading &&
            results.map((m) => (
              <Link
                key={m.id}
                href={`/files/${m.id}`}
                onClick={onClose}
                className="flex items-center gap-3 rounded-btn px-3 py-2 hover:bg-surface-hover"
              >
                <FileAudio size={16} className="shrink-0 text-primary" />
                <span className="flex-1 truncate text-sm text-main">{m.title}</span>
                <span className="text-xs text-muted">{m.collection?.name ?? "Sem coleção"}</span>
                <StatusBadge status={m.status} />
              </Link>
            ))}
        </div>
      </div>
    </div>
  );
}
