import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/formatar";

type Variante = "primario" | "outline" | "fantasma" | "perigo";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamanho?: "sm" | "md";
  icone?: ReactNode;
  carregando?: boolean;
  textoCarregando?: string;
}

const VARIANTES: Record<Variante, string> = {
  primario: "bg-action text-white border-transparent hover:bg-action-hover",
  outline: "bg-transparent text-main border-border hover:bg-surface-hover hover:border-primary",
  fantasma: "bg-transparent text-muted border-transparent hover:bg-surface-hover hover:text-main",
  perigo: "bg-danger text-white border-transparent hover:brightness-110",
};

/** Botão padrão Belov: raio 6px, borda 1px, estado de carregamento com texto contextual. */
export function Button({
  variante = "primario",
  tamanho = "md",
  icone,
  carregando = false,
  textoCarregando,
  className,
  children,
  disabled,
  type = "button",
  ...resto
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-btn border font-medium whitespace-nowrap transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-60",
        tamanho === "sm" ? "h-8 px-3 text-[13px]" : "h-9 px-4 text-sm",
        VARIANTES[variante],
        className,
      )}
      {...resto}
    >
      {carregando ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icone}
      {carregando && textoCarregando ? textoCarregando : children}
    </button>
  );
}
