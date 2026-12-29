import type { ReactNode } from "react";
import Image from "next/image";
import { cn } from "@/lib/formatar";
import { BelovLogo } from "./BelovLogo";

interface BelovSystemBrandProps {
  /** Slug do sistema: carrega o ícone esférico em /img/icone_<slug>.svg (gerado pelo script oficial). */
  slug?: string;
  /** Título da aplicação exibido acima da linha divisória em serifada itálica. */
  nome: string;
  /** Caminho customizado do ícone da aplicação (sobrescreve /img/icone_<slug>.svg). */
  iconeSrc?: string;
  /** Caminho da logo completa Belov para modo claro em App/ (padrão: /img/logobelov_modoclaro.svg). */
  logoBelovClaroSrc?: string;
  /** Caminho da logo completa Belov para modo escuro em App/ (padrão: /img/logobelov_modoescuro.svg). */
  logoBelovEscuroSrc?: string;
  /** Elemento React opcional para o ícone (ex.: <EsferaBelov ... />), substituindo a imagem. */
  icone?: ReactNode;
  /** Preserva maiúsculas/minúsculas do título (padrão false: exibe em minúsculas como no padrão Belov). */
  manterCaixa?: boolean;
  className?: string;
}

/**
 * Composição responsiva oficial da marca na Tela de Login (sem imagem PNG composta):
 * ícone da aplicação à esquerda (~31%) + título em texto real, linha divisória e a logo completa
 * oficial da Belov (BelovLogo -> /img/logobelov_modoclaro.svg e /img/logobelov_modoescuro.svg) à direita.
 * Escala proporcionalmente de celulares (320px) a monitores (1920px/2560px+) via container queries (cqw).
 */
export function BelovSystemBrand({
  slug,
  nome,
  iconeSrc,
  logoBelovClaroSrc = "/img/logobelov_modoclaro.svg",
  logoBelovEscuroSrc = "/img/logobelov_modoescuro.svg",
  icone,
  manterCaixa = false,
  className,
}: BelovSystemBrandProps) {
  const titulo = manterCaixa ? nome : nome.toLowerCase();
  const caminhoIcone = iconeSrc ?? (slug ? `/img/icone_${slug}.svg` : "");
  const tam = titulo.length;
  const classeTitulo =
    tam <= 11
      ? "text-[clamp(1.25rem,9.2cqw,4.5rem)]"
      : tam <= 16
        ? "text-[clamp(1.1rem,7.4cqw,3.6rem)]"
        : "text-[clamp(1rem,6cqw,2.9rem)]";

  return (
    <div
      aria-label={`${nome} — Belov Engenharia`}
      className={cn("belov-brand-lockup w-full max-w-[760px]", className)}
    >
      <div className="flex w-full items-center gap-[5.5cqw]">
        <div className="aspect-square w-[31cqw] shrink-0">
          {icone ? (
            <div className="size-full [&>svg]:size-full">{icone}</div>
          ) : (
            <Image
              src={caminhoIcone}
              alt={`Ícone do sistema ${nome}`}
              width={512}
              height={512}
              priority
              unoptimized
              className="size-full object-contain"
            />
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <span
            className={cn(
              "block font-serif-italic italic font-normal leading-[1.08] tracking-[-0.01em] text-login-brand-text break-words",
              classeTitulo,
            )}
          >
            {titulo}
          </span>
          <span
            aria-hidden
            className="my-[clamp(6px,1.8cqw,14px)] block h-[clamp(1.5px,0.28cqw,2.5px)] w-full bg-login-brand-text"
          />
          <BelovLogo
            responsivo
            priority
            claroSrc={logoBelovClaroSrc}
            escuroSrc={logoBelovEscuroSrc}
            className="self-end h-[clamp(16px,5.6cqw,43px)]"
          />
        </div>
      </div>
    </div>
  );
}
