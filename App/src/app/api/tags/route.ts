import { tagController } from "@/controllers/tag.controller";

export const dynamic = "force-dynamic";

export const GET = () => tagController.list();
