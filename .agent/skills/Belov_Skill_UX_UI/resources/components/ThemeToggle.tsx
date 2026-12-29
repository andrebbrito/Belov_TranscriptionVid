"use client";

import { Moon, Sun } from "lucide-react";
import type { Tema } from "@/lib/tema";
import { cn } from "@/lib/formatar";

interface ThemeToggleProps {
  tema: Tema;
  onAlternar: () => void;
  /** "login" usa as cores institucionais do card de login. */
  variante?: "app" | "login";
  className?: string;
}

/** Botão circular 40x40: lua no modo claro / sol no modo escuro. */
export function ThemeToggle({ tema, onAlternar, variante = "app", className }: ThemeToggleProps) {
  const escuro = tema === "dark";
  const rotulo = escuro ? "Ativar modo claro" : "Ativar modo escuro";
  return (
    <button
      type="button"
      onClick={onAlternar}
      aria-label={rotulo}
      title={rotulo}
      className={cn(
        "inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors",
        variante === "login"
          ? "border-login-toggle-border bg-login-toggle text-login-toggle-fg hover:border-login-focus hover:text-login-title"
          : "border-border bg-surface text-muted hover:bg-surface-hover hover:text-main",
        className,
      )}
    >
      {escuro ? <Sun className="size-[18px]" aria-hidden /> : <Moon className="size-[18px]" aria-hidden />}
    </button>
  );
}
