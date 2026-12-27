import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AppError, handle, noContent, ok, parseJson, parseQuery, toErrorResponse } from "@/lib/http";

const jsonOf = async (res: Response) => res.json() as Promise<Record<string, unknown>>;

describe("envelope de resposta", () => {
  it("ok envolve o payload em { data }", async () => {
    const res = ok({ a: 1 });
    expect(res.status).toBe(200);
    expect(await jsonOf(res)).toEqual({ data: { a: 1 } });
  });

  it("noContent retorna 204 sem corpo", () => {
    expect(noContent().status).toBe(204);
  });
});

describe("toErrorResponse", () => {
  it("mapeia AppError para o status do código", async () => {
    const res = toErrorResponse(new AppError("NOT_FOUND", "Não achei"));
    expect(res.status).toBe(404);
    expect(await jsonOf(res)).toEqual({ error: { code: "NOT_FOUND", message: "Não achei" } });
  });

  it("mapeia ZodError para 400 com details", async () => {
    const parsed = z.object({ a: z.string() }).safeParse({});
    const res = toErrorResponse(parsed.error);
    expect(res.status).toBe(400);
    const body = (await jsonOf(res)) as { error: { code: string; details: unknown[] } };
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details.length).toBeGreaterThan(0);
  });

  it.each([
    ["P2002", 409, "CONFLICT"],
    ["P2025", 404, "NOT_FOUND"],
    ["P2003", 400, "VALIDATION_ERROR"],
  ])("mapeia erro Prisma %s", async (code, status, apiCode) => {
    const err = Object.assign(new Error("prisma"), { name: "PrismaClientKnownRequestError", code });
    const res = toErrorResponse(err);
    expect(res.status).toBe(status);
    expect(((await jsonOf(res)) as { error: { code: string } }).error.code).toBe(apiCode);
  });

  it("oculta detalhes de erros inesperados", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = toErrorResponse(new Error("segredo interno"));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await jsonOf(res))).not.toContain("segredo interno");
    spy.mockRestore();
  });
});

describe("handle / parseJson / parseQuery", () => {
  it("handle converte exceções em resposta padronizada", async () => {
    const res = await handle(async () => {
      throw new AppError("CONFLICT", "dup");
    });
    expect(res.status).toBe(409);
  });

  it("parseJson rejeita JSON malformado", async () => {
    const req = new Request("http://t/x", { method: "POST", body: "{oops" });
    await expect(parseJson(req, z.object({}))).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("parseQuery lê searchParams", () => {
    const req = new Request("http://t/x?n=3");
    expect(parseQuery(req, z.object({ n: z.coerce.number() }))).toEqual({ n: 3 });
  });
});
