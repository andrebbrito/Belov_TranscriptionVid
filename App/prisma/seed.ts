import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DEFAULT_COLLECTIONS = [
  { name: "Debate", color: "#2563eb" },
  { name: "Interview", color: "#7c3aed" },
  { name: "Learning", color: "#059669" },
  { name: "Consultation", color: "#d97706" },
  { name: "Support Call", color: "#dc2626" },
  { name: "Vlog", color: "#db2777" },
];

const DEFAULT_TAGS = [
  { name: "Reunião", color: "#2563eb" },
  { name: "Entrevista", color: "#7c3aed" },
  { name: "Aula", color: "#059669" },
  { name: "Podcast", color: "#0891b2" },
  { name: "Atendimento", color: "#d97706" },
  { name: "Importante", color: "#dc2626" },
  { name: "Revisar", color: "#64748b" },
];

async function main() {
  for (const c of DEFAULT_COLLECTIONS) {
    await prisma.collection.upsert({
      where: { name: c.name },
      update: { isDefault: true },
      create: { ...c, isDefault: true },
    });
  }
  for (const t of DEFAULT_TAGS) {
    await prisma.tag.upsert({
      where: { name: t.name },
      update: { isDefault: true },
      create: { ...t, isDefault: true },
    });
  }
  console.log(`Seed concluído: ${DEFAULT_COLLECTIONS.length} coleções e ${DEFAULT_TAGS.length} tags padrão.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
