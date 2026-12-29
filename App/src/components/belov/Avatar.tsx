import { cn, iniciais } from "@/lib/formatar";

interface AvatarProps {
  nome: string;
  tamanho?: number;
  className?: string;
}

/** Avatar circular com gradiente 135deg #2980b9 -> #3498db e iniciais (único uso permitido de gradiente na UI). */
export function Avatar({ nome, tamanho = 32, className }: AvatarProps) {
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white select-none", className)}
      style={{
        width: tamanho,
        height: tamanho,
        fontSize: Math.max(10, Math.round(tamanho * 0.38)),
        background: "linear-gradient(135deg, #2980b9, #3498db)",
      }}
    >
      {iniciais(nome)}
    </span>
  );
}

/** Mini avatar + nome para tabelas. */
export function MiniAvatar({ nome }: { nome: string }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <Avatar nome={nome} tamanho={24} />
      <span className="truncate">{nome}</span>
    </span>
  );
}
