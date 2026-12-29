import { cn } from "@/lib/formatar";

interface BelovLogoProps {
  /** Altura em px (a largura acompanha a proporção 569:100). Sidebar: 30px. Ignorado se `responsivo` for true. */
  altura?: number;
  /** Quando true, omite width/height fixos para que a altura seja controlada via CSS (ex.: h-[5.6cqw] w-auto). */
  responsivo?: boolean;
  className?: string;
  titulo?: string;
}

/**
 * Assinatura oficial "[4 quadrados] BELOV" em vetor puro (sem fonte).
 * Usa currentColor: azul #0F62AC (text-belov) em fundos claros, branco em sidebars escuras e #4AA3E8 no Login escuro.
 * Mesmo desenho de public/img/logo_belov.svg (gerado por scripts/gerar-assets-sistema.mjs).
 */
export function BelovLogo({ altura = 30, responsivo = false, className, titulo = "Belov Engenharia" }: BelovLogoProps) {
  const quadrados: Array<[number, number]> = [
    [0, 0],
    [54, 0],
    [0, 54],
    [54, 54],
  ];
  return (
    <svg
      viewBox="0 0 569 100"
      {...(responsivo ? {} : { height: altura, width: (altura * 569) / 100 })}
      role="img"
      aria-label={titulo}
      className={cn("block shrink-0", responsivo && "aspect-[569/100]", className)}
    >
      <title>{titulo}</title>
      <g fill="none" stroke="currentColor" strokeWidth={12}>
        {quadrados.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x + 6} y={y + 6} width={34} height={34} rx={5} />
        ))}
      </g>
      <g transform="translate(126 0)" fill="none" stroke="currentColor" strokeWidth={20} strokeLinejoin="miter">
        <path d="M10 50 H45 A20 20 0 0 0 45 10 H10 V90 H50 A20 20 0 0 0 50 50 H10" />
        <path d="M159 10 H104 V90 H159 M104 50 H150" />
        <path d="M183 0 V90 H235" />
        <circle cx={299} cy={50} r={40} />
      </g>
      <polygon transform="translate(489 0)" fill="currentColor" points="0,0 22,0 40,70 58,0 80,0 51,100 29,100" />
    </svg>
  );
}

/**
 * Símbolo compacto "[4 quadrados]" da Belov em vetor puro (1:1, currentColor).
 * Usado no topo da sidebar quando recolhida no modo somente ícones (72px).
 */
export function BelovMark({ tamanho = 30, className, titulo = "Belov Engenharia" }: { tamanho?: number; className?: string; titulo?: string }) {
  const quadrados: Array<[number, number]> = [
    [0, 0],
    [54, 0],
    [0, 54],
    [54, 54],
  ];
  return (
    <svg
      viewBox="0 0 100 100"
      width={tamanho}
      height={tamanho}
      role="img"
      aria-label={titulo}
      className={cn("block shrink-0", className)}
    >
      <title>{titulo}</title>
      <g fill="none" stroke="currentColor" strokeWidth={12}>
        {quadrados.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x + 6} y={y + 6} width={34} height={34} rx={5} />
        ))}
      </g>
    </svg>
  );
}
