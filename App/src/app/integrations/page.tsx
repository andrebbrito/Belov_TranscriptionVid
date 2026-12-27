import { Plug } from "lucide-react";
import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/ui/PagePlaceholder";

export const metadata: Metadata = { title: "Integrações/MCP" };

export default function IntegrationsPage() {
  return (
    <PagePlaceholder
      title="Integrações/MCP"
      description="Conecte o Belov TranscriptionVid a outras ferramentas e agentes."
      phase="Planejado"
      icon={<Plug size={32} />}
    />
  );
}
