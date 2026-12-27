import { downloadController } from "@/controllers/download.controller";

export const dynamic = "force-dynamic";

export const GET = (req: Request) => downloadController.list(req);
export const POST = (req: Request) => downloadController.create(req);
