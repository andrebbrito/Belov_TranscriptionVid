import { DashboardView } from "@/components/dashboard/DashboardView";
import { getDashboardData } from "@/controllers/dashboard.controller";
import { collectionModel } from "@/models/collection.model";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [dashboard, allCollections] = await Promise.all([getDashboardData(), collectionModel.list()]);
  return <DashboardView {...dashboard} allCollections={allCollections} />;
}
