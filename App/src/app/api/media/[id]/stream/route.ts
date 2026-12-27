import { exportController } from "@/controllers/export.controller";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  return exportController.stream(req, id);
}
