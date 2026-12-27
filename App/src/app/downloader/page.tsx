import type { Metadata } from "next";
import { DownloaderView } from "@/components/downloader/DownloaderView";

export const metadata: Metadata = { title: "Downloader de mídia" };

export default async function DownloaderPage({ searchParams }: { searchParams: Promise<{ formato?: string }> }) {
  const { formato } = await searchParams;
  return <DownloaderView initialFormat={formato?.toLowerCase() === "mp3" ? "MP3" : "MP4"} />;
}
