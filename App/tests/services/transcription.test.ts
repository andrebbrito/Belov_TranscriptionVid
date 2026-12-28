import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/models/mediaFile.model", () => ({
  mediaFileModel: {
    findInternalById: vi.fn(),
    updatePipelineState: vi.fn(),
    requeueInterrupted: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock("@/models/transcriptSegment.model", () => ({
  transcriptSegmentModel: {
    replaceForMedia: vi.fn(),
  },
}));

import { resetEnvCache } from "@/lib/env";
import { mediaFileModel } from "@/models/mediaFile.model";
import { transcriptSegmentModel } from "@/models/transcriptSegment.model";
import { translationService } from "@/services/ai/translation.service";
import { parseFfmpegProbeOutput } from "@/services/media/ffmpeg.service";
import { buildWhisperEnv, parseWhisperOutputLine } from "@/services/transcription/local-whisper.provider";
import { MockTranscriptionProvider } from "@/services/transcription/mock.provider";
import { buildSpeakerLabels, transcriptionPipeline } from "@/services/transcription/pipeline.service";
import { createTranscriptionProvider } from "@/services/transcription/transcription.factory";

const mediaModel = vi.mocked(mediaFileModel);
const segmentModel = vi.mocked(transcriptSegmentModel);

beforeEach(() => {
  vi.clearAllMocks();
  process.env.DATABASE_URL = "file:./dev.db";
  process.env.TRANSCRIPTION_PROVIDER = "mock";
  process.env.AI_PROVIDER = "mock";
  delete process.env.DEEPGRAM_API_KEY;
  delete process.env.ASSEMBLYAI_API_KEY;
  resetEnvCache();
});

describe("Transcription providers e factory", () => {
  it("MockTranscriptionProvider gera segmentos com timestamps e diarização quando ativada", async () => {
    const provider = new MockTranscriptionProvider();
    const res = await provider.transcribe({
      audioPath: "/tmp/reuniao.wav",
      mimeType: "audio/wav",
      language: "pt",
      diarization: true,
    });
    expect(res.detectedLanguage).toBe("pt");
    expect(res.segments.length).toBeGreaterThan(0);
    expect(res.segments[0].startMs).toBe(0);
    expect(res.segments[0].endMs).toBeGreaterThan(0);
    expect(res.segments[0].speakerId).toBe("0");
    expect(res.segments[1].speakerId).toBe("1");
  });

  it("MockTranscriptionProvider omite speakerId quando diarization = false", async () => {
    const provider = new MockTranscriptionProvider();
    const res = await provider.transcribe({
      audioPath: "/tmp/reuniao.wav",
      mimeType: "audio/wav",
      language: "auto",
      diarization: false,
    });
    expect(res.segments.every((s) => s.speakerId === null)).toBe(true);
  });

  it("factory retorna mock por padrão e lança erro claro para deepgram/assemblyai sem chave", () => {
    expect(createTranscriptionProvider().name).toBe("mock");
    expect(() => createTranscriptionProvider("deepgram")).toThrow(/DEEPGRAM_API_KEY/);
    expect(() => createTranscriptionProvider("assemblyai")).toThrow(/ASSEMBLYAI_API_KEY/);
    expect(createTranscriptionProvider("local").name).toBe("local");
  });

  it("buildSpeakerLabels atribui Falante 1, Falante 2 na ordem de aparição", () => {
    const map = buildSpeakerLabels(["B", null, "A", "B"]);
    expect(map.get("B")).toBe("Falante 1");
    expect(map.get("A")).toBe("Falante 2");
    expect(map.size).toBe(2);
  });

  it("translationService traduz em lote no modo mock", async () => {
    const translated = await translationService.translateBatch(["Olá", "Mundo"], "en");
    expect(translated).toEqual(["[EN] Olá", "[EN] Mundo"]);
  });

  it("buildWhisperEnv injeta diretório do ffmpeg no PATH e define PYTHONIOENCODING=utf-8", () => {
    const env = buildWhisperEnv({ PATH: "/usr/bin" }, "/opt/ffmpeg/ffmpeg");
    expect(env.PYTHONIOENCODING).toBe("utf-8");
    expect(env.PYTHONUNBUFFERED).toBe("1");
    expect(env.PATH).toContain("/opt/ffmpeg");
  });

  it("parseFfmpegProbeOutput extrai duração e presença de vídeo do stderr do ffmpeg", () => {
    const sample = `
      Input #0, mov,mp4,m4a,3gp,3g2,mj2, from 'reuniao.mp4':
        Duration: 00:12:34.50, start: 0.000000, bitrate: 1024 kb/s
        Stream #0:0[0x1](und): Video: h264
        Stream #0:1[0x2](und): Audio: aac
    `;
    const parsed = parseFfmpegProbeOutput(sample);
    expect(parsed.durationSec).toBe(754.5);
    expect(parsed.hasVideo).toBe(true);
    expect(parsed.mimeType).toBe("video/mp4");
  });

  it("parseWhisperOutputLine reconhece segmentos, idioma detectado e progresso de download", () => {
    expect(parseWhisperOutputLine("[00:05.000 --> 00:12.500] Bom dia pessoal")).toEqual({
      type: "segment",
      endSec: 12.5,
      timestampLabel: "00:12",
      text: "Bom dia pessoal",
    });
    expect(parseWhisperOutputLine("[01:02:10.000 --> 01:02:15.000] Parte final")).toEqual({
      type: "segment",
      endSec: 3735,
      timestampLabel: "01:02:15",
      text: "Parte final",
    });
    expect(parseWhisperOutputLine("Detected language: Portuguese")).toEqual({
      type: "language",
      language: "Portuguese",
    });
    expect(parseWhisperOutputLine(" 48%|####      | 66M/139M [00:02<00:02]")).toEqual({
      type: "download",
      percent: 48,
    });
  });
});

describe("transcriptionPipeline.processOne", () => {
  it("executa pipeline completo: PROCESSING -> persiste segmentos com tradução -> COMPLETED", async () => {
    mediaModel.findInternalById.mockResolvedValue({
      id: "m1",
      title: "Reunião",
      originalName: "reuniao.mp3",
      sourceType: "UPLOAD",
      sourceUrl: null,
      storagePath: "media/reuniao.mp3",
      mimeType: "audio/mpeg",
      sizeBytes: 500,
      durationSec: null,
      status: "QUEUED",
      progress: 0,
      errorMessage: null,
      language: "pt",
      translateTo: "en",
      diarization: true,
    });
    mediaModel.updatePipelineState.mockResolvedValue(undefined);
    segmentModel.replaceForMedia.mockResolvedValue(4);

    await transcriptionPipeline.processOne("m1", {
      createProvider: () => new MockTranscriptionProvider(),
      probeMedia: vi.fn().mockResolvedValue({ durationSec: 18, mimeType: "audio/mpeg", hasVideo: false }),
      toTranscriptionAudio: vi.fn().mockRejectedValue(new Error("skip convert in test")),
      translateBatch: vi.fn().mockImplementation((texts: string[]) => Promise.resolve(texts.map((t) => `[EN] ${t}`))),
    });

    expect(segmentModel.replaceForMedia).toHaveBeenCalledTimes(1);
    const [, savedSegments] = segmentModel.replaceForMedia.mock.calls[0];
    expect(savedSegments.length).toBe(4);
    expect(savedSegments[0].speakerLabel).toBe("Falante 1");
    expect(savedSegments[1].speakerLabel).toBe("Falante 2");
    expect(savedSegments[0].translatedText).toMatch(/^\[EN\] /);

    expect(mediaModel.updatePipelineState).toHaveBeenLastCalledWith(
      "m1",
      expect.objectContaining({
        status: "COMPLETED",
        progress: 100,
        durationSec: 18,
        provider: "mock",
      }),
    );

    const telemetry = transcriptionPipeline.getTelemetry("m1");
    expect(telemetry?.progress).toBe(100);
    expect(telemetry?.steps.every((s) => s.status === "done")).toBe(true);
    expect((telemetry?.logs.length ?? 0)).toBeGreaterThan(0);
  });

  it("marca status ERROR quando o provider falha", async () => {
    mediaModel.findInternalById.mockResolvedValue({
      id: "m2",
      title: "Falha",
      originalName: "a.mp3",
      sourceType: "UPLOAD",
      sourceUrl: null,
      storagePath: "media/a.mp3",
      mimeType: "audio/mpeg",
      sizeBytes: 500,
      durationSec: 10,
      status: "QUEUED",
      progress: 0,
      errorMessage: null,
      language: "pt",
      translateTo: null,
      diarization: false,
    });
    mediaModel.updatePipelineState.mockResolvedValue(undefined);

    await transcriptionPipeline.processOne("m2", {
      createProvider: () => ({
        name: "mock",
        transcribe: vi.fn().mockRejectedValue(new Error("Falha simulada no provider")),
      }),
      toTranscriptionAudio: vi.fn().mockRejectedValue(new Error("skip")),
    });

    expect(mediaModel.updatePipelineState).toHaveBeenLastCalledWith(
      "m2",
      expect.objectContaining({
        status: "ERROR",
        errorMessage: "Falha simulada no provider",
      }),
    );
  });
});
