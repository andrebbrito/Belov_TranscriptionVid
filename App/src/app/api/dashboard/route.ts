import { dashboardController } from "@/controllers/dashboard.controller";

export const dynamic = "force-dynamic";

export const GET = () => dashboardController.get();
