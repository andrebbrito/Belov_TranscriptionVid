import { chatController } from "@/controllers/ai.controller";

type Ctx = { params: Promise<{ id: string; messageId: string }> };

export async function POST(_req: Request, { params }: Ctx) {
  const { id, messageId } = await params;
  return chatController.regenerate(id, messageId);
}
