import { downloadController } from "@/controllers/download.controller";

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return downloadController.remove(id);
}
