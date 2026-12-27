import { mediaController } from "@/controllers/media.controller";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return mediaController.get(id);
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  return mediaController.update(req, id);
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return mediaController.remove(id);
}
