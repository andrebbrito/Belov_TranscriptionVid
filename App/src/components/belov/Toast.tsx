"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, Info, Undo2, X, XCircle } from "lucide-react";
import { cn } from "@/lib/formatar";

type TipoToast = "sucesso" | "erro" | "info";

interface ToastItem {
  id: number;
  tipo: TipoToast;
  mensagem: string;
  onDesfazer?: () => void;
}

interface ToastApi {
  mostrar: (t: Omit<ToastItem, "id">) => void;
}

const ToastContexto = createContext<ToastApi | null>(null);
const DURACAO_MS = 6000;

/** Provedor de toasts com ação "Desfazer" (reversão não destrutiva). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [itens, setItens] = useState<ToastItem[]>([]);
  const proximoId = useRef(1);

  const remover = useCallback((id: number) => setItens((l) => l.filter((t) => t.id !== id)), []);
  const mostrar = useCallback((t: Omit<ToastItem, "id">) => {
    const id = proximoId.current++;
    setItens((l) => [...l.slice(-2), { ...t, id }]);
  }, []);

  return (
    <ToastContexto.Provider value={{ mostrar }}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2">
        {itens.map((t) => (
          <ToastCartao key={t.id} item={t} onFechar={() => remover(t.id)} />
        ))}
      </div>
    </ToastContexto.Provider>
  );
}

function ToastCartao({ item, onFechar }: { item: ToastItem; onFechar: () => void }) {
  const onFecharRef = useRef(onFechar);
  useEffect(() => {
    onFecharRef.current = onFechar;
  }, [onFechar]);
  useEffect(() => {
    const timer = window.setTimeout(() => onFecharRef.current(), DURACAO_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const Icone = item.tipo === "sucesso" ? CheckCircle2 : item.tipo === "erro" ? XCircle : Info;
  const cor = item.tipo === "sucesso" ? "text-success" : item.tipo === "erro" ? "text-danger" : "text-primary";
  return (
    <div role="status" className="pointer-events-auto flex animate-fade-in items-center gap-3 rounded-input border border-border bg-surface px-3.5 py-3 text-[13px] shadow-elevated">
      <Icone className={cn("size-[18px] shrink-0", cor)} aria-hidden />
      <span className="min-w-0 flex-1 text-main">{item.mensagem}</span>
      {item.onDesfazer && (
        <button
          type="button"
          onClick={() => {
            item.onDesfazer?.();
            onFechar();
          }}
          className="inline-flex cursor-pointer items-center gap-1 rounded-btn px-2 py-1 text-xs font-semibold text-primary-text hover:bg-surface-hover"
        >
          <Undo2 className="size-3.5" aria-hidden />
          Desfazer
        </button>
      )}
      <button type="button" onClick={onFechar} aria-label="Fechar notificação" className="cursor-pointer text-muted hover:text-main">
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}

export function useToast() {
  const ctx = useContext(ToastContexto);
  if (!ctx) throw new Error("useToast deve ser usado dentro de <ToastProvider>.");
  return ctx;
}
