import { describe, expect, it } from "vitest";
import { contentDisposition, parseRangeHeader } from "@/lib/range";

describe("parseRangeHeader", () => {
  it("retorna null sem header ou com formato não suportado", () => {
    expect(parseRangeHeader(null, 100)).toBeNull();
    expect(parseRangeHeader("bytes=0-10,20-30", 100)).toBeNull();
    expect(parseRangeHeader("items=0-1", 100)).toBeNull();
  });

  it("interpreta intervalos fechados, abertos e sufixo", () => {
    expect(parseRangeHeader("bytes=0-9", 100)).toEqual({ start: 0, end: 9 });
    expect(parseRangeHeader("bytes=50-", 100)).toEqual({ start: 50, end: 99 });
    expect(parseRangeHeader("bytes=-10", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRangeHeader("bytes=90-500", 100)).toEqual({ start: 90, end: 99 });
  });

  it("sinaliza intervalos insatisfatíveis", () => {
    expect(parseRangeHeader("bytes=100-", 100)).toBe("unsatisfiable");
    expect(parseRangeHeader("bytes=20-10", 100)).toBe("unsatisfiable");
    expect(parseRangeHeader("bytes=-0", 100)).toBe("unsatisfiable");
  });
});

describe("contentDisposition", () => {
  it("gera fallback ASCII e filename* UTF-8", () => {
    const v = contentDisposition('Reunião "final".pdf');
    expect(v).toContain('filename="Reuniao _final_.pdf"');
    expect(v).toContain("filename*=UTF-8''Reuni%C3%A3o%20%22final%22.pdf");
  });
});
