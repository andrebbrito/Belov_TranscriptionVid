import { mediaController } from "@/controllers/media.controller";

export const dynamic = "force-dynamic";

export const GET = (req: Request) => mediaController.list(req);
export const POST = (req: Request) => mediaController.create(req);
