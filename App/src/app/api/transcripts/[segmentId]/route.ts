import { transcriptController } from "@/controllers/transcript.controller";

type Ctx = { params: Promise<{ segmentId: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { segmentId } = await params;
  return transcriptController.updateSegment(req, segmentId);
}
