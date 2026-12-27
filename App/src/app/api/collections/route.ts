import { collectionController } from "@/controllers/collection.controller";

export const dynamic = "force-dynamic";

export const GET = () => collectionController.list();
export const POST = (req: Request) => collectionController.create(req);
