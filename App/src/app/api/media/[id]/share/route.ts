import { shareController } from "@/controllers/share.controller";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return shareController.create(id);
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return shareController.revoke(id);
}
