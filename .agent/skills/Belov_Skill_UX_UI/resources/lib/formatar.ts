/** Formatadores pt-BR usados em toda a interface Belov. */
const numero = new Intl.NumberFormat("pt-BR");
const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const percentual = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

export const formatarNumero = (v: number) => numero.format(v);
export const formatarMoeda = (v: number) => moeda.format(v);
export const formatarPercentual = (fracao: number) => percentual.format(fracao);

export function formatarData(iso: string) {
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

export function formatarDataHora(iso: string) {
  return `${formatarData(iso)} ${iso.slice(11, 16)}`;
}

/** Iniciais para avatar: "Ana Souza" -> "AS". */
export function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  const primeira = partes[0][0] ?? "";
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : "";
  return (primeira + ultima).toUpperCase();
}

export const cn = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(" ");
