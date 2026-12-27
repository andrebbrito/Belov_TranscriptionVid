"use client";

import { Download, Files, FolderOpen, Home, NotebookPen, Plug, Search, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SearchModal } from "@/components/layout/SearchModal";

type NavItem = { href: string; label: string; icon: LucideIcon };

const SECTIONS: { title?: string; items: NavItem[] }[] = [
  { items: [{ href: "/", label: "Início", icon: Home }] },
  {
    title: "Agentes",
    items: [
      { href: "/recorder", label: "Anotador de reuniões", icon: NotebookPen },
      { href: "/downloader", label: "Downloader de mídia", icon: Download },
    ],
  },
  {
    title: "Recursos",
    items: [
      { href: "/files", label: "Todos os arquivos", icon: Files },
      { href: "/collections", label: "Coleções", icon: FolderOpen },
      { href: "/integrations", label: "Integrações/MCP", icon: Plug },
    ],
  },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar() {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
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
  }, []);

  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
      <Link href="/" className="flex items-center gap-2 px-5 pt-5 pb-4">
        <Image src="/logobelov.png" alt="Belov" width={92} height={26} priority />
        <span className="text-sm font-semibold text-slate-700">TranscriptionVid</span>
      </Link>

      <div className="px-3">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 hover:border-slate-300"
        >
          <Search size={16} />
          <span className="flex-1 text-left">Pesquisar</span>
          <kbd className="rounded border border-slate-200 bg-white px-1.5 text-[10px]">Ctrl K</kbd>
        </button>
      </div>

      <nav className="mt-4 flex-1 space-y-5 overflow-y-auto px-3">
        {SECTIONS.map((section, i) => (
          <div key={section.title ?? i}>
            {section.title && (
              <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">{section.title}</p>
            )}
            <ul className="space-y-0.5">
              {section.items.map(({ href, label, icon: Icon }) => {
                const active = isActive(pathname, href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                        active ? "bg-brand-50 font-medium text-brand-700" : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <Icon size={17} />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <p className="px-5 py-4 text-[11px] text-slate-400">Belov TranscriptionVid · MVP</p>

      {searchOpen && <SearchModal onClose={() => setSearchOpen(false)} />}
    </aside>
  );
}
