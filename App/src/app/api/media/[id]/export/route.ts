import { exportController } from "@/controllers/export.controller";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  return exportController.export(req, id);
}
