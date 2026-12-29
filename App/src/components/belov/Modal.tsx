"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/formatar";

interface ModalProps {
  aberto: boolean;
  onFechar: () => void;
  titulo: string;
  subtitulo?: string;
  icone?: ReactNode;
  children: ReactNode;
  rodape?: ReactNode;
  /** md = 520px, lg = 760px, xl = 1000px (drill-down) */
  tamanho?: "md" | "lg" | "xl";
}

const LARGURAS = { md: "max-w-[520px]", lg: "max-w-[760px]", xl: "max-w-[1000px]" };
const FOCAVEIS = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Modal acessível: fecha com Esc e clique no backdrop, prende o foco (Tab/Shift+Tab),
 * devolve o foco ao elemento de origem e trava a rolagem do fundo. Raio 14px.
 */
export function Modal({ aberto, onFechar, titulo, subtitulo, icone, children, rodape, tamanho = "md" }: ModalProps) {
  const painelRef = useRef<HTMLDivElement>(null);
  const tituloId = useId();
  const onFecharRef = useRef(onFechar);

  useEffect(() => {
    onFecharRef.current = onFechar;
  }, [onFechar]);

  useEffect(() => {
    if (!aberto) return;
    const origem = document.activeElement as HTMLElement | null;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const painel = painelRef.current;
    const primeiro = painel?.querySelector<HTMLElement>(FOCAVEIS);
    (primeiro ?? painel)?.focus();

    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onFecharRef.current();
        return;
      }
      if (e.key !== "Tab" || !painel) return;
      const itens = Array.from(painel.querySelectorAll<HTMLElement>(FOCAVEIS));
      if (itens.length === 0) return;
      const ini = itens[0];
      const fim = itens[itens.length - 1];
      if (e.shiftKey && document.activeElement === ini) {
        e.preventDefault();
        fim.focus();
      } else if (!e.shiftKey && document.activeElement === fim) {
        e.preventDefault();
        ini.focus();
      }
    };
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = overflowAnterior;
      origem?.focus?.();
    };
  }, [aberto]);

  if (!aberto) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:items-center sm:p-6"
      style={{ background: "var(--backdrop)" }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onFechar();
      }}
    >
      <div
        ref={painelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        tabIndex={-1}
        className={cn(
          "my-auto flex max-h-[calc(100dvh-2rem)] w-full animate-fade-in flex-col rounded-modal border border-border bg-surface shadow-elevated outline-none",
          LARGURAS[tamanho],
        )}
      >
        <header className="flex items-start gap-3 border-b border-border px-5 py-4">
          {icone && <span className="mt-0.5 text-primary">{icone}</span>}
          <div className="min-w-0 flex-1">
            <h2 id={tituloId} className="text-lg font-semibold text-main">
              {titulo}
            </h2>
            {subtitulo && <p className="mt-0.5 text-[13px] text-muted">{subtitulo}</p>}
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar"
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-btn text-muted hover:bg-surface-hover hover:text-main"
          >
            <X className="size-[18px]" aria-hidden />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {rodape && <footer className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-3">{rodape}</footer>}
      </div>
    </div>,
    document.body,
  );
}
