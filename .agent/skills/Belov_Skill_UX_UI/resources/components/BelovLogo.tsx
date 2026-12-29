import Image from "next/image";
import { cn } from "@/lib/formatar";

interface BelovLogoProps {
  /** Altura em px no modo fixo (proporção natural 776:183). Sidebar: 30px. Ignorado se `responsivo` for true. */
  altura?: number;
  /** Quando true, deixa a altura ser controlada via classes CSS (ex.: h-[clamp(16px,5.6cqw,43px)] w-auto). */
  responsivo?: boolean;
  /** Caminho da logo completa para tema claro dentro de App/ (padrão: /img/logobelov_modoclaro.svg). */
  claroSrc?: string;
  /** Caminho da logo completa para tema escuro dentro de App/ (padrão: /img/logobelov_modoescuro.svg). */
  escuroSrc?: string;
  priority?: boolean;
  className?: string;
  titulo?: string;
}

/**
 * Logo completa oficial da Belov (ícone + nome BELOV), vinculada exclusivamente aos arquivos SVG
 * replicados em App/public/img/ a partir de img/ do Harness:
 * - Modo claro:  /img/logobelov_modoclaro.svg  (#0F62AC)
 * - Modo escuro: /img/logobelov_modoescuro.svg (#FFFFFF)
 */
export function BelovLogo({
  altura = 30,
  responsivo = false,
  claroSrc = "/img/logobelov_modoclaro.svg",
  escuroSrc = "/img/logobelov_modoescuro.svg",
  priority = false,
  className,
  titulo = "Belov Engenharia",
}: BelovLogoProps) {
  const estilo = responsivo ? undefined : { height: altura };
  const classesBase = cn("w-auto shrink-0 object-contain", className);

  return (
    <>
      <Image
        src={claroSrc}
        alt={titulo}
        width={776}
        height={183}
        priority={priority}
        unoptimized
        style={estilo}
        className={cn("block dark:hidden", classesBase)}
      />
      <Image
        src={escuroSrc}
        alt={titulo}
        width={776}
        height={183}
        priority={priority}
        unoptimized
        style={estilo}
        className={cn("hidden dark:block", classesBase)}
      />
    </>
  );
}

interface BelovMarkProps {
  /** Lado em px (proporção natural 111:111). Sidebar recolhida: 30px. */
  tamanho?: number;
  /** Caminho da logo reduzida para tema claro dentro de App/ (padrão: /img/logobelovreduz_modoclaro.svg). */
  claroSrc?: string;
  /** Caminho da logo reduzida para tema escuro dentro de App/ (padrão: /img/logobelovreduz_modoescuro.svg). */
  escuroSrc?: string;
  className?: string;
  titulo?: string;
}

/**
 * Logo reduzida oficial da Belov (somente ícone 2×2), vinculada exclusivamente aos arquivos SVG
 * replicados em App/public/img/ a partir de img/ do Harness:
 * - Modo claro:  /img/logobelovreduz_modoclaro.svg  (#0F62AC)
 * - Modo escuro: /img/logobelovreduz_modoescuro.svg (#FFFFFF)
 * Usada no topo da sidebar recolhida (72px) e em espaços compactos.
 */
export function BelovMark({
  tamanho = 30,
  claroSrc = "/img/logobelovreduz_modoclaro.svg",
  escuroSrc = "/img/logobelovreduz_modoescuro.svg",
  className,
  titulo = "Belov Engenharia",
}: BelovMarkProps) {
  const estilo = { width: tamanho, height: tamanho };
  const classesBase = cn("shrink-0 object-contain", className);

  return (
    <>
      <Image
        src={claroSrc}
        alt={titulo}
        width={111}
        height={111}
        unoptimized
        style={estilo}
        className={cn("block dark:hidden", classesBase)}
      />
      <Image
        src={escuroSrc}
        alt={titulo}
        width={111}
        height={111}
        unoptimized
        style={estilo}
        className={cn("hidden dark:block", classesBase)}
      />
    </>
  );
}
