import type { ReactNode } from "react";
import { cn } from "@/lib/formatar";

type TomKpi = "info" | "sucesso" | "atencao" | "perigo";

const TOM_ICONE: Record<TomKpi, string> = {
  info: "tom-info",
  sucesso: "tom-sucesso",
  atencao: "tom-atencao",
  perigo: "tom-perigo",
};

interface KpiCardProps {
  icone: ReactNode;
  rotulo: string;
  valor: string;
  legenda?: string;
  tom?: TomKpi;
}

/** KPI Stat Card: ícone semântico, rótulo uppercase, valor 30px tabular-nums, elevação -2px no hover. */
export function KpiCard({ icone, rotulo, valor, legenda, tom = "info" }: KpiCardProps) {
  return (
    <article className="rounded-card border border-border bg-surface p-5 shadow-card transition-transform duration-150 hover:-translate-y-0.5">
      <span className={cn("mb-4 inline-flex size-10 items-center justify-center rounded-input border [&>svg]:size-5", TOM_ICONE[tom])} aria-hidden>
        {icone}
      </span>
      <p className="text-[13px] font-medium tracking-wide text-muted uppercase">{rotulo}</p>
      <p className="mt-1 text-[30px] leading-tight font-bold text-main tabular-nums">{valor}</p>
      {legenda && <p className="mt-1 text-xs text-muted">{legenda}</p>}
    </article>
  );
}
