import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/formatar";

export type TipoAlerta = "erro" | "atencao" | "sucesso" | "info";

const CONFIG: Record<TipoAlerta, { classe: string; Icone: typeof Info; papel: "alert" | "status" }> = {
  erro: { classe: "tom-perigo", Icone: XCircle, papel: "alert" },
  atencao: { classe: "tom-atencao", Icone: AlertTriangle, papel: "alert" },
  sucesso: { classe: "tom-sucesso", Icone: CheckCircle2, papel: "status" },
  info: { classe: "tom-info", Icone: Info, papel: "status" },
};

interface AlertProps {
  tipo: TipoAlerta;
  titulo?: string;
  children?: ReactNode;
  acao?: ReactNode;
  onFechar?: () => void;
  className?: string;
}

/** Alerta semântico inline (fundo translúcido + borda 30% + texto 100%), raio 8px. */
export function Alert({ tipo, titulo, children, acao, onFechar, className }: AlertProps) {
  const { classe, Icone, papel } = CONFIG[tipo];
  return (
    <div role={papel} className={cn("flex items-start gap-3 rounded-input border px-3.5 py-3 text-[13px] leading-snug", classe, className)}>
      <Icone className="mt-px size-[18px] shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        {titulo && <p className="font-semibold">{titulo}</p>}
        {children && <div className={cn(titulo && "mt-0.5", "opacity-95")}>{children}</div>}
      </div>
      {acao}
      {onFechar && (
        <button type="button" onClick={onFechar} aria-label="Fechar alerta" className="cursor-pointer rounded p-0.5 opacity-80 hover:opacity-100">
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
