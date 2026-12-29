"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import { formatarNumero } from "@/lib/formatar";

export interface PontoMensal {
  mes: string;
  mesExtenso: string;
  valor: number;
}

interface MonthlyBarChartProps {
  dados: PontoMensal[];
  /** Índice do mês clicado (drill-down). */
  onSelecionar?: (indice: number) => void;
  unidade?: string;
  altura?: number;
}

function DicaTooltip({ active, payload, unidade }: TooltipContentProps & { unidade: string }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload as PontoMensal;
  return (
    <div className="rounded-input border border-border bg-surface px-3 py-2 text-[13px] shadow-elevated">
      <p className="font-semibold text-main">{p.mesExtenso}</p>
      <p className="text-muted">
        <span className="font-semibold text-main tabular-nums">{formatarNumero(p.valor)}</span> {unidade}
      </p>
    </div>
  );
}

/**
 * Barras verticais verdes (--success), cantos arredondados (radius 4), somente grade horizontal
 * em --border, tooltip pt-BR e clique por barra para drill-down.
 */
export function MonthlyBarChart({ dados, onSelecionar, unidade = "registros", altura = 300 }: MonthlyBarChartProps) {
  return (
    <div style={{ height: altura }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={dados} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="mes" tickLine={false} axisLine={false} tick={{ fill: "var(--text-muted)", fontSize: 12 }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: "var(--text-muted)", fontSize: 12 }} allowDecimals={false} />
          <Tooltip
            cursor={{ fill: "var(--surface-hover)" }}
            content={(props) => <DicaTooltip {...(props as TooltipContentProps)} unidade={unidade} />}
          />
          <Bar
            dataKey="valor"
            name={unidade}
            radius={[4, 4, 0, 0]}
            maxBarSize={44}
            onClick={(_, indice) => onSelecionar?.(indice)}
            fill="var(--success)"
            animationDuration={500}
            className={onSelecionar ? "cursor-pointer" : undefined}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
