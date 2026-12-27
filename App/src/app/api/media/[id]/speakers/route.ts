import { transcriptController } from "@/controllers/transcript.controller";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  return transcriptController.renameSpeaker(req, id);
}
