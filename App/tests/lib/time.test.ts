import { describe, expect, it } from "vitest";
import { formatDuration, formatExpiresIn, formatSrtTime, formatTimestamp, formatVttTime, hoursUntil } from "@/lib/time";

describe("formatDuration", () => {
  it("formata segundos como HH:MM:SS", () => {
    expect(formatDuration(0)).toBe("00:00:00");
    expect(formatDuration(59.4)).toBe("00:00:59");
    expect(formatDuration(61)).toBe("00:01:01");
    expect(formatDuration(3725)).toBe("01:02:05");
    expect(formatDuration(36000)).toBe("10:00:00");
  });

  it("retorna marcador para valores ausentes ou inválidos", () => {
    expect(formatDuration(null)).toBe("--:--:--");
    expect(formatDuration(undefined)).toBe("--:--:--");
    expect(formatDuration(-1)).toBe("--:--:--");
    expect(formatDuration(Number.NaN)).toBe("--:--:--");
  });
});

describe("formatTimestamp", () => {
  it("usa MM:SS para mídias com menos de 1h", () => {
    expect(formatTimestamp(0)).toBe("00:00");
    expect(formatTimestamp(65_400)).toBe("01:05");
    expect(formatTimestamp(65_400, 1_800_000)).toBe("01:05");
  });

  it("usa HH:MM:SS quando a mídia tem 1h ou mais", () => {
    expect(formatTimestamp(65_400, 3_600_000)).toBe("00:01:05");
    expect(formatTimestamp(3_725_000)).toBe("01:02:05");
  });
});

describe("formatos de legenda", () => {
  it("SRT usa vírgula e VTT usa ponto nos milissegundos", () => {
    expect(formatSrtTime(3_725_042)).toBe("01:02:05,042");
    expect(formatVttTime(3_725_042)).toBe("01:02:05.042");
    expect(formatSrtTime(0)).toBe("00:00:00,000");
  });
});

describe("expiração", () => {
  it("calcula horas restantes sem valores negativos", () => {
    const now = new Date("2026-12-27T12:00:00Z");
    expect(hoursUntil(new Date("2027-01-03T12:00:00Z"), now)).toBe(168);
    expect(hoursUntil("2026-12-27T11:00:00Z", now)).toBe(0);
  });

  it("gera texto amigável", () => {
    expect(formatExpiresIn(168)).toBe("expira em 7 dias");
    expect(formatExpiresIn(30)).toBe("expira em 1 dia");
    expect(formatExpiresIn(5)).toBe("expira em 5 h");
    expect(formatExpiresIn(0)).toBe("expirado");
  });
});
