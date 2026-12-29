import type { TagDTO } from "@/lib/dto";

type Props = { tag: TagDTO; active?: boolean; onClick?: () => void; small?: boolean };

export function TagPill({ tag, active = false, onClick, small = false }: Props) {
  const color = tag.color ?? "#64748b";
  const size = small ? "px-2 py-0.5 text-[11px]" : "px-3 py-1 text-xs";
  const content = (
    <>
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: active ? "#fff" : color }} />
      {tag.name}
    </>
  );
  const base = `inline-flex items-center gap-1.5 rounded-full border font-medium ${size}`;
  if (!onClick) {
    return <span className={`${base} border-border bg-surface text-muted`}>{content}</span>;
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`${base} cursor-pointer transition-colors ${
        active ? "border-transparent text-white" : "border-border bg-surface text-muted hover:bg-surface-hover hover:text-main"
      }`}
      style={active ? { backgroundColor: color } : undefined}
    >
      {content}
    </button>
  );
}
