import { shareController } from "@/controllers/share.controller";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ token: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { token } = await params;
  return shareController.getPublic(token);
}
