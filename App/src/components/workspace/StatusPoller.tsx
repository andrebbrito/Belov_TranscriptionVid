"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Atualiza a página (Server Component) periodicamente enquanto a transcrição estiver em andamento. */
export function StatusPoller({ active, intervalMs = 4000 }: { active: boolean; intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => router.refresh(), intervalMs);
    return () => clearInterval(id);
  }, [active, intervalMs, router]);
  return null;
}
