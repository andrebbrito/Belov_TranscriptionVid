import { useId, type ComponentType, type SVGProps } from "react";

interface EsferaBelovProps {
  corClara: string;
  corEscura: string;
  /** Ícone vetorial (ex.: lucide-react) usado como glifo. */
  Glifo: ComponentType<SVGProps<SVGSVGElement> & { strokeWidth?: number }>;
  corGlifo?: string;
  tamanho?: number;
  rotulo: string;
}

/**
 * Esfera oficial estilo Belov Hub renderizada em React (mesmos parâmetros do gerador de assets):
 * radialGradient com brilho em cx=32% cy=28% + glifo centralizado ocupando ~54% do diâmetro.
 */
export function EsferaBelov({ corClara, corEscura, Glifo, corGlifo = "#FFFFFF", tamanho = 64, rotulo }: EsferaBelovProps) {
  const id = useId().replace(/:/g, "");
  const glifo = 512 * 0.54;
  return (
    <svg viewBox="0 0 512 512" width={tamanho} height={tamanho} role="img" aria-label={rotulo} className="shrink-0">
      <defs>
        <radialGradient id={`${id}-c`} cx="32%" cy="28%" r="78%" fx="32%" fy="28%">
          <stop offset="0%" stopColor={corClara} />
          <stop offset="45%" stopColor={corClara} />
          <stop offset="100%" stopColor={corEscura} />
        </radialGradient>
        <radialGradient id={`${id}-b`} cx="32%" cy="28%" r="34%" fx="32%" fy="28%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.38} />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx="256" cy="256" r="256" fill={`url(#${id}-c)`} />
      <circle cx="256" cy="256" r="256" fill={`url(#${id}-b)`} />
      <Glifo x={(512 - glifo) / 2} y={(512 - glifo) / 2} width={glifo} height={glifo} color={corGlifo} strokeWidth={2.6} aria-hidden />
    </svg>
  );
}
