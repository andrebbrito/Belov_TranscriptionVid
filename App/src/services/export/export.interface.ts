import type { MediaFileDTO, SummaryContent, TranscriptSegmentDTO } from "@/lib/dto";
import type { ExportOptions } from "@/lib/validators/transcript";

export type ExportData = {
  media: MediaFileDTO;
  segments: TranscriptSegmentDTO[];
  summary?: SummaryContent;
};

export interface ExportGenerator {
  readonly format: ExportOptions["format"];
  readonly mimeType: string;
  readonly extension: string;
  generate(data: ExportData, options: ExportOptions): Promise<Buffer>;
}
