import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

interface EmptyStateProps {
  titulo: string;
  descricao?: string;
  icone?: ReactNode;
  acao?: ReactNode;
}

/** Estado vazio claro: diz o que aconteceu e o que fazer a seguir. */
export function EmptyState({ titulo, descricao, icone, acao }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-border px-6 py-10 text-center">
      <div className="mb-3 text-muted">{icone ?? <Inbox className="size-8" aria-hidden />}</div>
      <p className="font-semibold text-main">{titulo}</p>
      {descricao && <p className="mt-1 max-w-sm text-[13px] text-muted">{descricao}</p>}
      {acao && <div className="mt-4">{acao}</div>}
    </div>
  );
}
