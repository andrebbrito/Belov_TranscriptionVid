"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Sidebar } from "@/components/layout/Sidebar";

/** Shell da aplicação. Páginas públicas (`/share/*`) são renderizadas sem Sidebar. */
export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/share/")) {
    return <main className="min-h-screen">{children}</main>;
  }
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="min-w-0 flex-1 pb-16">{children}</main>
    </div>
  );
}
