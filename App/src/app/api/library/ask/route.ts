import { libraryController } from "@/controllers/ai.controller";

export const POST = (req: Request) => libraryController.ask(req);
