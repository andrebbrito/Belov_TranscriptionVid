import type { ReactNode } from "react";
import { cn } from "@/lib/formatar";

export type TomBadge = "info" | "sucesso" | "perigo" | "atencao" | "neutro";

const TONS: Record<TomBadge, string> = {
  info: "tom-info",
  sucesso: "tom-sucesso",
  perigo: "tom-perigo",
  atencao: "tom-atencao",
  neutro: "tom-neutro",
};

interface BadgeProps {
  tom?: TomBadge;
  children: ReactNode;
  /** "pill" (raio 12px) para status; "codigo" (raio 6px, mono) para códigos/IDs. */
  formato?: "pill" | "codigo";
  icone?: ReactNode;
  className?: string;
}

export function Badge({ tom = "neutro", children, formato = "pill", icone, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 border px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        formato === "pill" ? "rounded-panel" : "rounded-btn font-mono",
        TONS[tom],
        className,
      )}
    >
      {icone}
      {children}
    </span>
  );
}
