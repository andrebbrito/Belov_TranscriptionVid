"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/formatar";

export type StatusBorda = "sucesso" | "atencao" | "perigo" | "info";

const BORDA: Record<StatusBorda, string> = {
  sucesso: "border-l-success",
  atencao: "border-l-warning",
  perigo: "border-l-danger",
  info: "border-l-primary",
};

export interface ItemAcordeao {
  id: string;
  titulo: ReactNode;
  resumo?: ReactNode;
  status?: StatusBorda;
  conteudo: ReactNode;
}

/** Lista de cards acordeão com "Expandir Todos / Recolher Todos" e borda esquerda 4px de status. */
export function AccordionGroup({ itens, rotuloLista }: { itens: ItemAcordeao[]; rotuloLista?: string }) {
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  const todosAbertos = itens.length > 0 && abertos.size === itens.length;

  const alternar = (id: string) =>
    setAbertos((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        {rotuloLista && <p className="text-[13px] text-muted">{rotuloLista}</p>}
        <button
          type="button"
          onClick={() => setAbertos(todosAbertos ? new Set() : new Set(itens.map((i) => i.id)))}
          className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-btn border border-border px-2.5 py-1 text-xs font-semibold text-main hover:bg-surface-hover"
        >
          {todosAbertos ? <ChevronsDownUp className="size-3.5" aria-hidden /> : <ChevronsUpDown className="size-3.5" aria-hidden />}
          {todosAbertos ? "Recolher Todos" : "Expandir Todos"}
        </button>
      </div>
      <div className="flex flex-col gap-2">
        {itens.map((item) => {
          const aberto = abertos.has(item.id);
          const painelId = `acordeao-${item.id}`;
          return (
            <div key={item.id} className={cn("overflow-hidden rounded-input border border-l-4 border-border bg-surface", BORDA[item.status ?? "info"])}>
              <button
                type="button"
                aria-expanded={aberto}
                aria-controls={painelId}
                onClick={() => alternar(item.id)}
                className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left hover:bg-surface-hover"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-main">{item.titulo}</span>
                  {item.resumo && <span className="mt-0.5 block text-xs text-muted">{item.resumo}</span>}
                </span>
                <ChevronDown className={cn("size-4 shrink-0 text-muted transition-transform", aberto && "rotate-180")} aria-hidden />
              </button>
              {aberto && (
                <div id={painelId} className="border-t border-border px-4 py-3">
                  {item.conteudo}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Info-grid chave/valor: rótulo 11px uppercase + valor. */
export function InfoGrid({ itens }: { itens: Array<{ rotulo: string; valor: ReactNode; mono?: boolean }> }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 md:grid-cols-3">
      {itens.map((i) => (
        <div key={i.rotulo} className="min-w-0">
          <dt className="text-[11px] font-semibold tracking-wider text-muted uppercase">{i.rotulo}</dt>
          <dd className={cn("mt-0.5 truncate text-[13px] text-main", i.mono && "font-mono")}>{i.valor}</dd>
        </div>
      ))}
    </dl>
  );
}
