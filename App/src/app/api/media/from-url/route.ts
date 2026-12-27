import { mediaController } from "@/controllers/media.controller";

export const runtime = "nodejs";

export const POST = (req: Request) => mediaController.fromUrl(req);
