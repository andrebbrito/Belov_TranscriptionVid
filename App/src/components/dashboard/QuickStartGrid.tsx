"use client";

import {
  Captions,
  FileAudio,
  FolderPlus,
  Languages,
  Link2,
  MessageSquare,
  Mic,
  Music,
  NotebookPen,
  Sparkles,
  Video,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

export type QuickAction = "upload" | "link" | "new-collection";

type Item = { label: string; description: string; icon: LucideIcon } & ({ href: string } | { action: QuickAction });

/** Os 11 atalhos rápidos da seção "Começar" (specs/projeto/projeto.md, Seção 4.1). */
export const QUICK_START_ITEMS: Item[] = [
  { label: "Transcrever arquivo", description: "Áudio ou vídeo do computador", icon: FileAudio, action: "upload" },
  { label: "Transcrever link", description: "YouTube, X, TikTok, Instagram", icon: Link2, action: "link" },
  { label: "Gravar áudio", description: "Direto pelo microfone", icon: Mic, href: "/recorder" },
  { label: "Anotador de reuniões", description: "Grave e gere notas", icon: NotebookPen, href: "/recorder?modo=reuniao" },
  { label: "Baixar vídeo", description: "MP4 de 360p a 4K", icon: Video, href: "/downloader" },
  { label: "Baixar áudio MP3", description: "Extraia o áudio de um link", icon: Music, href: "/downloader?formato=mp3" },
  { label: "Gerar legendas", description: "Exporte SRT e VTT", icon: Captions, href: "/files" },
  { label: "Resumir com IA", description: "Tópicos e próximos passos", icon: Sparkles, href: "/files" },
  { label: "Perguntar à IA", description: "Converse com a transcrição", icon: MessageSquare, href: "/files" },
  { label: "Traduzir transcrição", description: "Versão em outro idioma", icon: Languages, href: "/files" },
  { label: "Nova coleção", description: "Organize seus arquivos", icon: FolderPlus, action: "new-collection" },
];

export function QuickStartGrid({ onAction }: { onAction: (action: QuickAction) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
      {QUICK_START_ITEMS.map((item) => {
        const Icon = item.icon;
        const content = (
          <>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <Icon size={18} />
            </span>
            <span className="min-w-0 text-left">
              <span className="block truncate text-sm font-medium">{item.label}</span>
              <span className="block truncate text-xs text-slate-500">{item.description}</span>
            </span>
          </>
        );
        const cls = "card flex cursor-pointer items-center gap-3 p-3 transition-shadow hover:shadow-md";
        return "href" in item ? (
          <Link key={item.label} href={item.href} className={cls}>{content}</Link>
        ) : (
          <button key={item.label} type="button" className={cls} onClick={() => onAction(item.action)}>{content}</button>
        );
      })}
    </div>
  );
}
