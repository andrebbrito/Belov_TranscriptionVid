import { chatController } from "@/controllers/ai.controller";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return chatController.list(id);
}

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  return chatController.ask(req, id);
}
