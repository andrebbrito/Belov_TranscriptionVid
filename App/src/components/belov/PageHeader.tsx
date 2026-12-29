import type { ReactNode } from "react";

interface PageHeaderProps {
  /** Ícone azul representativo da tela (obrigatório em toda tela central). */
  icone: ReactNode;
  /** Título curto H1 da tela (obrigatório em toda tela central). */
  titulo: string;
  /** Descrição clara do que é e para que serve esta tela (obrigatório em toda tela central). */
  subtitulo: string;
  /** Filtros/ações alinhados à direita do título (ex.: pills de ANO/MÊS). */
  acoes?: ReactNode;
}

/** Cabeçalho obrigatório de toda tela central: ícone azul + H1 (26px) + descrição da tela + filtros/ações. */
export function PageHeader({ icone, titulo, subtitulo, acoes }: PageHeaderProps) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="flex items-center gap-2.5 text-[26px] leading-tight font-semibold text-main">
          <span className="text-primary [&>svg]:size-7" aria-hidden>
            {icone}
          </span>
          {titulo}
        </h1>
        <p className="mt-1 text-sm text-muted">{subtitulo}</p>
      </div>
      {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
    </header>
  );
}

/** Título H2 de card/painel com ícone azul e divisor inferior. */
export function SectionTitle({ icone, children, acoes }: { icone?: ReactNode; children: ReactNode; acoes?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3 border-b border-border pb-3">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-main">
        {icone && (
          <span className="text-primary [&>svg]:size-5" aria-hidden>
            {icone}
          </span>
        )}
        {children}
      </h2>
      {acoes}
    </div>
  );
}
