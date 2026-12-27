import { mediaController } from "@/controllers/media.controller";

export const runtime = "nodejs";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return mediaController.transcribe(req, id);
}
