import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/models/collection.model", () => ({
  collectionModel: {
    list: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

import { collectionController } from "@/controllers/collection.controller";
import { collectionModel } from "@/models/collection.model";

const model = vi.mocked(collectionModel);
const dto = { id: "c1", name: "Debate", color: "#2563eb", isDefault: false, mediaCount: 0, updatedAt: "2026-12-27T00:00:00.000Z" };
const jsonReq = (body: unknown, method = "POST") =>
  new Request("http://localhost/api/collections", { method, body: JSON.stringify(body) });

beforeEach(() => vi.clearAllMocks());

describe("collectionController", () => {
  it("list retorna { data } com as coleções", async () => {
    model.list.mockResolvedValue([dto]);
    const res = await collectionController.list();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: [dto] });
  });

  it("create valida e retorna 201", async () => {
    model.create.mockResolvedValue(dto);
    const res = await collectionController.create(jsonReq({ name: " Debate ", color: "#2563eb" }));
    expect(res.status).toBe(201);
    expect(model.create).toHaveBeenCalledWith({ name: "Debate", color: "#2563eb" });
  });

  it("create retorna 400 sem chamar o model quando inválido", async () => {
    const res = await collectionController.create(jsonReq({ name: "" }));
    expect(res.status).toBe(400);
    expect(model.create).not.toHaveBeenCalled();
  });

  it("create retorna 409 em nome duplicado (P2002)", async () => {
    model.create.mockRejectedValue(Object.assign(new Error("dup"), { name: "PrismaClientKnownRequestError", code: "P2002" }));
    const res = await collectionController.create(jsonReq({ name: "Debate" }));
    expect(res.status).toBe(409);
  });

  it("update retorna 404 quando a coleção não existe (P2025)", async () => {
    model.update.mockRejectedValue(Object.assign(new Error("nf"), { name: "PrismaClientKnownRequestError", code: "P2025" }));
    const res = await collectionController.update(jsonReq({ name: "Novo" }, "PATCH"), "x");
    expect(res.status).toBe(404);
  });

  it("remove retorna 204 e 404 conforme existência", async () => {
    model.findById.mockResolvedValueOnce(dto).mockResolvedValueOnce(null);
    expect((await collectionController.remove("c1")).status).toBe(204);
    expect(model.delete).toHaveBeenCalledWith("c1");
    expect((await collectionController.remove("x")).status).toBe(404);
  });
});
