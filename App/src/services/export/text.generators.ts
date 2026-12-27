import { formatSrtTime, formatVttTime } from "@/lib/time";
import { buildLines, linePrefix, shouldIncludeSummary, summarySections } from "./export.helpers";
import type { ExportGenerator } from "./export.interface";

const utf8 = (s: string) => Buffer.from(s, "utf8");

export const txtGenerator: ExportGenerator = {
  format: "txt",
  mimeType: "text/plain; charset=utf-8",
  extension: ".txt",
  async generate(data, options) {
    const out: string[] = [data.media.title, ""];
    if (shouldIncludeSummary(data, options)) {
      out.push("RESUMO DA IA", "");
      for (const sec of summarySections(data.summary)) {
        out.push(`${sec.title}:`, ...sec.bullets.map((b) => `  - ${b}`), "");
      }
      out.push("TRANSCRIÇÃO", "");
    }
    for (const line of buildLines(data, options)) out.push(`${linePrefix(line)}${line.text}`);
    return utf8(`${out.join("\n")}\n`);
  },
};

const mdEscape = (s: string) => s.replace(/([\\`*_[\]<>#])/g, "\\$1");

export const mdGenerator: ExportGenerator = {
  format: "md",
  mimeType: "text/markdown; charset=utf-8",
  extension: ".md",
  async generate(data, options) {
    const out: string[] = [`# ${mdEscape(data.media.title)}`, ""];
    if (shouldIncludeSummary(data, options)) {
      out.push("## Resumo da IA", "");
      for (const sec of summarySections(data.summary)) {
        out.push(`### ${mdEscape(sec.title)}`, "", ...sec.bullets.map((b) => `- ${mdEscape(b)}`), "");
      }
      out.push("## Transcrição", "");
    }
    for (const line of buildLines(data, options)) {
      const ts = line.timestamp ? `\`${line.timestamp}\` ` : "";
      const sp = line.speaker ? `**${mdEscape(line.speaker)}:** ` : "";
      out.push(`${ts}${sp}${mdEscape(line.text)}`, "");
    }
    return utf8(out.join("\n"));
  },
};

/** Texto da legenda: nome do falante opcional (marcadores de tempo são sempre incluídos em SRT/VTT). */
function cueText(line: { speaker: string | null; text: string }): string {
  return line.speaker ? `${line.speaker}: ${line.text}` : line.text;
}

export const srtGenerator: ExportGenerator = {
  format: "srt",
  mimeType: "application/x-subrip; charset=utf-8",
  extension: ".srt",
  async generate(data, options) {
    const cues = buildLines(data, options, true).map(
      (line, i) => `${i + 1}\n${formatSrtTime(line.startMs)} --> ${formatSrtTime(line.endMs)}\n${cueText(line)}\n`,
    );
    return utf8(cues.join("\n"));
  },
};

export const vttGenerator: ExportGenerator = {
  format: "vtt",
  mimeType: "text/vtt; charset=utf-8",
  extension: ".vtt",
  async generate(data, options) {
    const cues = buildLines(data, options, true).map((line) => {
      const text = line.speaker ? `<v ${line.speaker.replace(/>/g, "")}>${line.text}` : line.text;
      return `${formatVttTime(line.startMs)} --> ${formatVttTime(line.endMs)}\n${text}\n`;
    });
    return utf8(["WEBVTT", "", ...cues].join("\n"));
  },
};
