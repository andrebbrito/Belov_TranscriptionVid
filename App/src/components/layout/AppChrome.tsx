"use client";

import { Files, FolderOpen, LayoutDashboard, Mic } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AppShell, type ItemNavegacao, type UsuarioSessao } from "@/components/belov/AppShell";
import { ToastProvider } from "@/components/belov/Toast";
import { SearchModal } from "@/components/layout/SearchModal";

const NAVEGACAO: ItemNavegacao[] = [
  { href: "/dashboard", rotulo: "Início", Icone: LayoutDashboard },
  { href: "/recorder", rotulo: "Gravar áudio", Icone: Mic },
  { href: "/files", rotulo: "Todos os arquivos", Icone: Files },
  { href: "/collections", rotulo: "Coleções", Icone: FolderOpen },
];

// Dados padrão do MVP local (sem sessão/RM). Substituir pelos dados do usuário autenticado quando integrado ao RM.
const USUARIO_LOCAL: UsuarioSessao = {
  nome: "Usuário Local",
  perfil: "Operador",
  origem: "Local",
  email: "transcriptionvid@belov.com.br",
};

/** Shell da aplicação. Tela de Login (`/`) e páginas públicas (`/share/*`) são renderizadas sem AppShell. */
export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);

  const semShell = pathname === "/" || pathname?.startsWith("/share/");

  useEffect(() => {
    if (semShell) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [semShell]);

  if (semShell) {
    return <ToastProvider>{children}</ToastProvider>;
  }

  return (
    <ToastProvider>
      <AppShell
        sistema="Belov TranscriptionVid"
        navegacao={NAVEGACAO}
        usuario={USUARIO_LOCAL}
        onSair={() => router.push("/")}
      >
        {children}
      </AppShell>
      {searchOpen && <SearchModal onClose={() => setSearchOpen(false)} />}
    </ToastProvider>
  );
}
