const pad = (n: number, size = 2) => String(Math.floor(n)).padStart(size, "0");

/** Duração em segundos -> `HH:MM:SS` (nulo/inválido -> `--:--:--`). */
export function formatDuration(totalSec: number | null | undefined): string {
  if (totalSec == null || !Number.isFinite(totalSec) || totalSec < 0) return "--:--:--";
  const s = Math.round(totalSec);
  return `${pad(s / 3600)}:${pad((s % 3600) / 60)}:${pad(s % 60)}`;
}

/** Timestamp em ms -> `MM:SS` quando a mídia tem menos de 1h, senão `HH:MM:SS`. */
export function formatTimestamp(ms: number, mediaDurationMs?: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const longMedia = (mediaDurationMs ?? ms) >= 3_600_000;
  const s = totalSec % 60;
  if (longMedia) return `${pad(totalSec / 3600)}:${pad((totalSec % 3600) / 60)}:${pad(s)}`;
  return `${pad(totalSec / 60)}:${pad(s)}`;
}

function clockWithMs(ms: number, sep: "," | "."): string {
  const v = Math.max(0, Math.round(ms));
  const totalSec = Math.floor(v / 1000);
  return `${pad(totalSec / 3600)}:${pad((totalSec % 3600) / 60)}:${pad(totalSec % 60)}${sep}${pad(v % 1000, 3)}`;
}

/** `HH:MM:SS,mmm` (SRT). */
export const formatSrtTime = (ms: number) => clockWithMs(ms, ",");
/** `HH:MM:SS.mmm` (WebVTT). */
export const formatVttTime = (ms: number) => clockWithMs(ms, ".");

/** Data -> `dd/mm/aaaa, hh:mm` (pt-BR). */
export function formatDateTime(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Horas inteiras restantes até `expiresAt` (mínimo 0). */
export function hoursUntil(expiresAt: Date | string, now: Date = new Date()): number {
  const target = typeof expiresAt === "string" ? new Date(expiresAt) : expiresAt;
  return Math.max(0, Math.floor((target.getTime() - now.getTime()) / 3_600_000));
}

/** Texto amigável para expiração de downloads (ex.: "expira em 6 dias", "expira em 5 h"). */
export function formatExpiresIn(hours: number): string {
  if (hours <= 0) return "expirado";
  if (hours >= 48) return `expira em ${Math.floor(hours / 24)} dias`;
  if (hours >= 24) return "expira em 1 dia";
  return `expira em ${hours} h`;
}
