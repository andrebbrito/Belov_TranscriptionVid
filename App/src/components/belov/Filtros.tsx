"use client";

import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/formatar";

interface FilterPillProps<T extends string | number> {
  rotulo: string;
  valor: T;
  opcoes: Array<{ valor: T; texto: string }>;
  onChange: (v: T) => void;
}

/** Filtro em formato pill: "ANO 2026 ▾" — select nativo estilizado (acessível por teclado). */
export function FilterPill<T extends string | number>({ rotulo, valor, opcoes, onChange }: FilterPillProps<T>) {
  return (
    <label className="relative inline-flex h-9 items-center gap-2 rounded-full border border-border bg-surface pr-8 pl-4 text-[13px] hover:border-primary">
      <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">{rotulo}</span>
      <select
        value={String(valor)}
        onChange={(e) => {
          const escolhida = opcoes.find((o) => String(o.valor) === e.target.value);
          if (escolhida) onChange(escolhida.valor);
        }}
        className="cursor-pointer appearance-none bg-transparent font-semibold text-main outline-none [&>option]:bg-surface"
      >
        {opcoes.map((o) => (
          <option key={String(o.valor)} value={String(o.valor)}>
            {o.texto}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-4 text-muted" aria-hidden />
    </label>
  );
}

interface SegmentedControlProps<T extends string> {
  rotulo: string;
  valor: T;
  opcoes: Array<{ valor: T; texto: string; contagem?: number }>;
  onChange: (v: T) => void;
}

/** Controle segmentado (ex.: Todos / Prontos / Pendentes) com contagem opcional. */
export function SegmentedControl<T extends string>({ rotulo, valor, opcoes, onChange }: SegmentedControlProps<T>) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-border bg-surface p-1 [scrollbar-width:none]">
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => onChange(o.valor)}
            className={cn(
              "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium whitespace-nowrap transition-colors",
              ativo ? "bg-action text-white" : "text-muted hover:bg-surface-hover hover:text-main",
            )}
          >
            {o.texto}
            {o.contagem !== undefined && (
              <span className={cn("rounded-full px-1.5 text-[11px] tabular-nums", ativo ? "bg-white/20" : "bg-surface-active")}>{o.contagem}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
