import { collectionController } from "@/controllers/collection.controller";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  return collectionController.update(req, id);
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return collectionController.remove(id);
}
