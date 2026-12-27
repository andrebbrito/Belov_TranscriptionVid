import { downloadController } from "@/controllers/download.controller";

export const POST = (req: Request) => downloadController.analyze(req);
