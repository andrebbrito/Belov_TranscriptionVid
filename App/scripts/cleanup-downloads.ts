/**
 * Rotina de limpeza do Downloader: remove arquivos com `expiresAt` vencido e marca os jobs como EXPIRED.
 * Uso: `npm run cleanup:downloads` (pode ser agendado no Agendador de Tarefas / cron).
 */
import { db } from "@/lib/db";
import { downloadService } from "@/services/downloader/download.service";

async function main() {
  const count = await downloadService.cleanupExpired();
  console.log(`[cleanup:downloads] ${count} download(s) expirado(s) removido(s).`);
}

main()
  .catch((err) => {
    console.error("[cleanup:downloads] falha:", err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
