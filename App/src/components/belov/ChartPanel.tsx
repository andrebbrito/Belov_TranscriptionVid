import type { ReactNode } from "react";
import { MousePointerClick } from "lucide-react";
import { SectionTitle } from "./PageHeader";

interface ChartPanelProps {
  titulo: string;
  icone?: ReactNode;
  /** Texto do badge azul pulsante de dica (ex.: "Clique em um mês para ver os detalhes"). */
  dica?: string;
  children: ReactNode;
  className?: string;
}

/** Painel de gráfico (raio 12px) com H2 + divisor e dica de interação opcional. */
export function ChartPanel({ titulo, icone, dica, children, className }: ChartPanelProps) {
  return (
    <section className={`rounded-panel border border-border bg-surface p-5 shadow-card ${className ?? ""}`}>
      <SectionTitle
        icone={icone}
        acoes={
          dica && (
            <span className="tom-info hidden animate-pulse-soft items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium sm:inline-flex">
              <MousePointerClick className="size-3.5" aria-hidden />
              {dica}
            </span>
          )
        }
      >
        {titulo}
      </SectionTitle>
      {children}
    </section>
  );
}
