import type { ReactNode } from "react";

type Props = { title: string; description: string; phase: string; icon?: ReactNode; children?: ReactNode };

/** Página-base de navegação, preparada para evolução nas próximas fases. */
export function PagePlaceholder({ title, description, phase, icon, children }: Props) {
  return (
    <div className="mx-auto max-w-5xl px-8 py-10">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
      <div className="card mt-8 flex flex-col items-center gap-3 px-6 py-16 text-center">
        {icon && <div className="text-brand-600">{icon}</div>}
        <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">{phase}</span>
        <p className="max-w-md text-sm text-slate-500">
          Este módulo está em construção e será habilitado nas próximas entregas do Belov TranscriptionVid.
        </p>
        {children}
      </div>
    </div>
  );
}
