import { AppError, created, handle, noContent, ok, parseJson } from "@/lib/http";
import { createCollectionSchema, updateCollectionSchema } from "@/lib/validators/collection";
import { collectionModel } from "@/models/collection.model";

export const collectionController = {
  list: () => handle(async () => ok(await collectionModel.list())),

  create: (req: Request) =>
    handle(async () => {
      const input = await parseJson(req, createCollectionSchema);
      return created(await collectionModel.create(input));
    }),

  update: (req: Request, id: string) =>
    handle(async () => {
      const input = await parseJson(req, updateCollectionSchema);
      return ok(await collectionModel.update(id, input));
    }),

  remove: (id: string) =>
    handle(async () => {
      const existing = await collectionModel.findById(id);
      if (!existing) throw new AppError("NOT_FOUND", "Coleção não encontrada.");
      await collectionModel.delete(id);
      return noContent();
    }),
};
