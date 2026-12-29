"use client";

import { useCallback, useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LogOut, Mail, ShieldCheck, Building2, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useTema } from "@/lib/tema";
import { cn } from "@/lib/formatar";
import { Avatar } from "./Avatar";
import { BelovLogo, BelovMark } from "./BelovLogo";
import { Button } from "./Button";
import { InfoGrid } from "./Accordion";
import { Modal } from "./Modal";
import { ThemeToggle } from "./ThemeToggle";

const CHAVE_SIDEBAR = "belov-sidebar-recolhida";
const ouvintesSidebar = new Set<() => void>();

function assinarSidebar(cb: () => void) {
  ouvintesSidebar.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === CHAVE_SIDEBAR) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    ouvintesSidebar.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function lerSidebarRecolhida(): boolean {
  try {
    return window.localStorage.getItem(CHAVE_SIDEBAR) === "1";
  } catch {
    return false;
  }
}

export interface ItemNavegacao {
  href: string;
  rotulo: string;
  Icone: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

export interface UsuarioSessao {
  nome: string;
  perfil: string;
  origem: string;
  email: string;
}

interface AppShellProps {
  /** Subtítulo sob o logo Belov (nome do sistema). */
  sistema: string;
  navegacao: ItemNavegacao[];
  /** Dados do usuário logado, fornecidos pela sessão do PROJETO (hoje via RM). A skill não gerencia sessão. */
  usuario: UsuarioSessao;
  /** Encerramento de sessão implementado pelo PROJETO (ex.: logout no RM + redirecionar para /login). */
  onSair: () => void;
  children: ReactNode;
}

/**
 * App Shell autenticado padrão Belov:
 * - Sidebar retrátil no desktop: 260px aberta / 72px recolhida (somente ícones), com botão de abrir/fechar no rodapé;
 * - Barra de utilidades (Tema + Pill de Perfil -> Modal de Perfil) encostada bem no canto superior direito da página;
 * - Abaixo de 768px a sidebar vira barra superior com sublinhado azul de 4px.
 */
export function AppShell({ sistema, navegacao, usuario, onSair, children }: AppShellProps) {
  const pathname = usePathname();
  const { tema, alternar } = useTema("app");
  const [perfilAberto, setPerfilAberto] = useState(false);
  const recolhida = useSyncExternalStore(assinarSidebar, lerSidebarRecolhida, () => false);
  const ativo = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const alternarSidebar = useCallback(() => {
    const proximo = !lerSidebarRecolhida();
    try {
      window.localStorage.setItem(CHAVE_SIDEBAR, proximo ? "1" : "0");
    } catch {
      /* ambiente sem storage */
    }
    ouvintesSidebar.forEach((cb) => cb());
  }, []);

  return (
    <div className="min-h-dvh bg-bg text-main md:flex">
      <a href="#conteudo" className="sr-only z-50 rounded-btn bg-action px-3 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Pular para o conteúdo
      </a>

      {/* Sidebar retrátil (desktop: 260px aberta / 72px somente ícones) / Barra superior (mobile) */}
      <aside
        className={cn(
          "border-b border-border bg-surface md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:flex-col md:border-r md:border-b-0 md:transition-[width] md:duration-200",
          recolhida ? "md:w-[72px]" : "md:w-[260px]",
        )}
      >
        <div
          className={cn(
            "flex items-center justify-between gap-3 px-5 pt-4 pb-2 md:block",
            recolhida ? "md:px-0 md:pt-6 md:pb-5" : "md:px-6 md:pt-7 md:pb-6",
          )}
        >
          <div className={cn(recolhida && "md:flex md:justify-center")} title={recolhida ? `Belov — ${sistema}` : undefined}>
            {recolhida ? (
              <>
                <span className="inline-flex md:hidden">
                  <BelovLogo altura={30} />
                </span>
                <span className="hidden md:inline-flex">
                  <BelovMark tamanho={30} titulo={`Belov — ${sistema}`} />
                </span>
              </>
            ) : (
              <BelovLogo altura={30} />
            )}
            <p className={cn("mt-2 text-xs font-medium tracking-wide text-muted", recolhida && "md:hidden")}>{sistema}</p>
          </div>
          <button
            type="button"
            onClick={onSair}
            aria-label="Sair do sistema"
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-btn text-danger-text hover:bg-surface-hover md:hidden"
          >
            <LogOut className="size-[18px]" aria-hidden />
          </button>
        </div>

        <nav aria-label="Navegação principal" className="md:flex-1 md:overflow-y-auto">
          <ul className="flex gap-1 overflow-x-auto px-3 [scrollbar-width:none] md:flex-col md:gap-0.5 md:px-0 [&::-webkit-scrollbar]:hidden">
            {navegacao.map(({ href, rotulo, Icone }) => {
              const atual = ativo(href);
              return (
                <li key={href} className="shrink-0">
                  <Link
                    href={href}
                    aria-current={atual ? "page" : undefined}
                    title={recolhida ? rotulo : undefined}
                    className={cn(
                      "flex items-center gap-3 text-sm font-medium transition-colors",
                      "border-b-4 px-3 py-3 md:border-b-0 md:border-l-4 md:py-3",
                      recolhida ? "md:justify-center md:px-0" : "md:px-6",
                      atual
                        ? "border-primary text-main md:bg-surface-active"
                        : "border-transparent text-muted hover:bg-surface-hover hover:text-main",
                    )}
                  >
                    <Icone className={cn("size-[18px] shrink-0", atual && "text-primary")} aria-hidden />
                    <span className={cn(recolhida && "md:sr-only")}>{rotulo}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="hidden border-t border-border p-3 md:flex md:flex-col md:gap-1">
          <button
            type="button"
            onClick={onSair}
            title={recolhida ? "Sair" : undefined}
            aria-label="Sair"
            className={cn(
              "flex w-full cursor-pointer items-center gap-3 rounded-btn py-2.5 text-sm font-medium text-danger-text hover:bg-surface-hover",
              recolhida ? "justify-center px-0" : "px-3",
            )}
          >
            <LogOut className="size-[18px] shrink-0" aria-hidden />
            <span className={cn(recolhida && "sr-only")}>Sair</span>
          </button>
          <button
            type="button"
            onClick={alternarSidebar}
            aria-expanded={!recolhida}
            aria-label={recolhida ? "Expandir menu lateral" : "Recolher menu lateral"}
            title={recolhida ? "Expandir menu" : "Recolher menu"}
            className={cn(
              "flex w-full cursor-pointer items-center gap-3 rounded-btn py-2.5 text-sm font-medium text-muted hover:bg-surface-hover hover:text-main",
              recolhida ? "justify-center px-0" : "px-3",
            )}
          >
            {recolhida ? (
              <PanelLeftOpen className="size-[18px] shrink-0" aria-hidden />
            ) : (
              <PanelLeftClose className="size-[18px] shrink-0" aria-hidden />
            )}
            <span className={cn(recolhida && "sr-only")}>Recolher menu</span>
          </button>
        </div>
      </aside>

      {/* Área principal */}
      <div className={cn("min-w-0 flex-1 md:transition-[margin] md:duration-200", recolhida ? "md:ml-[72px]" : "md:ml-[260px]")}>
        {/* Barra de utilidades (Tema + Perfil) encostada bem no canto superior direito da página */}
        <div className="flex w-full items-center justify-end gap-2.5 px-4 pt-3 pb-1 md:px-5 md:pt-4 md:pb-0">
          <ThemeToggle tema={tema} onAlternar={alternar} />
          <button
            type="button"
            onClick={() => setPerfilAberto(true)}
            aria-haspopup="dialog"
            className="flex h-10 cursor-pointer items-center gap-2.5 rounded-full border border-border bg-surface py-1 pr-3 pl-1 shadow-card hover:bg-surface-hover"
          >
            <Avatar nome={usuario.nome} tamanho={32} />
            <span className="hidden text-left leading-tight sm:block">
              <span className="block max-w-[180px] truncate text-xs font-semibold text-main uppercase">{usuario.nome}</span>
              <span className="block text-[11px] text-muted">
                {usuario.perfil} · {usuario.origem}
              </span>
            </span>
            <ChevronDown className="size-4 text-muted" aria-hidden />
          </button>
        </div>

        <main id="conteudo" className="mx-auto w-full max-w-[1400px] px-5 pt-2 pb-5 md:px-10 md:pt-2 md:pb-10">
          {children}
        </main>
      </div>

      <Modal
        aberto={perfilAberto}
        onFechar={() => setPerfilAberto(false)}
        titulo="Meu perfil"
        subtitulo="Dados da sessão atual"
        rodape={
          <>
            <Button variante="outline" onClick={() => setPerfilAberto(false)}>
              Fechar
            </Button>
            <Button variante="perigo" icone={<LogOut className="size-4" aria-hidden />} onClick={onSair}>
              Sair
            </Button>
          </>
        }
      >
        <div className="mb-5 flex items-center gap-4">
          <Avatar nome={usuario.nome} tamanho={56} />
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-main uppercase">{usuario.nome}</p>
            <p className="text-[13px] text-muted">{usuario.perfil}</p>
          </div>
        </div>
        <InfoGrid
          itens={[
            { rotulo: "Perfil", valor: <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-3.5 text-primary" aria-hidden />{usuario.perfil}</span> },
            { rotulo: "Origem", valor: <span className="inline-flex items-center gap-1.5"><Building2 className="size-3.5 text-primary" aria-hidden />{usuario.origem}</span> },
            { rotulo: "E-mail", valor: <span className="inline-flex items-center gap-1.5"><Mail className="size-3.5 text-primary" aria-hidden />{usuario.email}</span> },
          ]}
        />
      </Modal>
    </div>
  );
}
