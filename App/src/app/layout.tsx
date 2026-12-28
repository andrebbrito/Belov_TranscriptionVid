import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppChrome } from "@/components/layout/AppChrome";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Belov TranscriptionVid", template: "%s · Belov TranscriptionVid" },
  description: "Biblioteca de conhecimento a partir de áudio e vídeo: transcrição, resumo e chat com IA.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <AppChrome>{children}</AppChrome>
      </body>
    </html>
  );
}
