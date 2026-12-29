"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/formatar";

interface SearchableSelectProps {
  rotulo: string;
  opcoes: string[];
  valor: string;
  onChange: (v: string) => void;
  placeholder?: string;
  erro?: string;
  obrigatorio?: boolean;
}

/** Combobox pesquisável (padrão ARIA combobox + listbox), estilizado nos dois temas. */
export function SearchableSelect({ rotulo, opcoes, valor, onChange, placeholder = "Selecione...", erro, obrigatorio }: SearchableSelectProps) {
  const id = useId();
  const listaId = `${id}-lista`;
  const erroId = `${id}-erro`;
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [ativo, setAtivo] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{Diacritic}/gu, "");
    if (!termo) return opcoes;
    return opcoes.filter((o) => o.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{Diacritic}/gu, "").includes(termo));
  }, [busca, opcoes]);

  const escolher = (v: string) => {
    onChange(v);
    setBusca("");
    setAberto(false);
  };

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-main">
        {rotulo}
        {obrigatorio && <span className="text-danger-text"> *</span>}
      </label>
      <div
        className={cn(
          "flex h-9 items-center gap-2 rounded-btn border bg-bg px-3 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary",
          erro ? "border-danger" : "border-border",
        )}
      >
        <Search className="size-4 shrink-0 text-muted" aria-hidden />
        <input
          ref={inputRef}
          id={id}
          role="combobox"
          aria-expanded={aberto}
          aria-controls={listaId}
          aria-autocomplete="list"
          aria-invalid={!!erro || undefined}
          aria-describedby={erro ? erroId : undefined}
          aria-activedescendant={aberto && filtradas[ativo] ? `${listaId}-${ativo}` : undefined}
          value={aberto ? busca : valor}
          placeholder={valor || placeholder}
          onFocus={() => {
            setAberto(true);
            setAtivo(0);
          }}
          onBlur={() => window.setTimeout(() => setAberto(false), 120)}
          onChange={(e) => {
            setBusca(e.target.value);
            setAberto(true);
            setAtivo(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setAberto(true);
              setAtivo((a) => Math.min(a + 1, filtradas.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setAtivo((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && aberto && filtradas[ativo]) {
              e.preventDefault();
              escolher(filtradas[ativo]);
            } else if (e.key === "Escape" && aberto) {
              e.stopPropagation();
              setAberto(false);
            }
          }}
          className="h-full min-w-0 flex-1 bg-transparent text-sm text-main outline-none placeholder:text-muted"
        />
        <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden />
      </div>
      {aberto && (
        <ul id={listaId} role="listbox" className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-input border border-border bg-surface py-1 shadow-elevated">
          {filtradas.length === 0 && <li className="px-3 py-2 text-[13px] text-muted">Nenhuma opção encontrada</li>}
          {filtradas.map((o, i) => (
            <li
              key={o}
              id={`${listaId}-${i}`}
              role="option"
              aria-selected={o === valor}
              onMouseDown={(e) => {
                e.preventDefault();
                escolher(o);
              }}
              onMouseEnter={() => setAtivo(i)}
              className={cn("flex cursor-pointer items-center justify-between px-3 py-2 text-[13px] text-main", i === ativo && "bg-surface-hover")}
            >
              {o}
              {o === valor && <Check className="size-4 text-primary" aria-hidden />}
            </li>
          ))}
        </ul>
      )}
      {erro && (
        <p id={erroId} className="mt-1 text-xs text-danger-text">
          {erro}
        </p>
      )}
    </div>
  );
}
