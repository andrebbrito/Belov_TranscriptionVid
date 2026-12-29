import { formatarNumero, formatarPercentual } from "@/lib/formatar";
import { EmptyState } from "./EmptyState";

export interface ItemRanking {
  rotulo: string;
  valor: number;
}

interface HorizontalRankingProps {
  itens: ItemRanking[];
  /** Limite de itens exibidos (o restante é somado em "Outros"). */
  limite?: number;
}

/**
 * Ranking em barras horizontais (substitui gráficos de pizza): trilha --bg, preenchimento único azul,
 * rótulo truncado à esquerda, valor em negrito + percentual muted à direita, do maior para o menor.
 */
export function HorizontalRanking({ itens, limite = 6 }: HorizontalRankingProps) {
  if (itens.length === 0) return <EmptyState titulo="Sem dados no período" descricao="Altere os filtros para ver o ranking." />;
  const ordenados = [...itens].sort((a, b) => b.valor - a.valor);
  const total = ordenados.reduce((s, i) => s + i.valor, 0);
  const visiveis = ordenados.slice(0, limite);
  const resto = ordenados.slice(limite).reduce((s, i) => s + i.valor, 0);
  if (resto > 0) visiveis.push({ rotulo: "Outros", valor: resto });
  const maior = visiveis[0]?.valor || 1;

  return (
    <ul className="flex flex-col gap-3.5">
      {visiveis.map((item) => (
        <li key={item.rotulo}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
            <span className="min-w-0 truncate text-main" title={item.rotulo}>
              {item.rotulo}
            </span>
            <span className="shrink-0 tabular-nums">
              <strong className="font-semibold text-main">{formatarNumero(item.valor)}</strong>
              <span className="ml-1.5 text-muted">{formatarPercentual(total ? item.valor / total : 0)}</span>
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-bg" aria-hidden>
            <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${(item.valor / maior) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
