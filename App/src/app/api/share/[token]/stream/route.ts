import { shareController } from "@/controllers/share.controller";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ token: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const { token } = await params;
  return shareController.streamPublic(req, token);
}
