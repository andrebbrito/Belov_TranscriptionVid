# Contratos Públicos — `Belov_TranscriptionVid`

> Rotas HTTP, schemas de dados e interfaces de integração. Nunca inclua chaves, tokens ou dados reais de produção. Arquitetura e camadas em [`projeto.md`](projeto.md); variáveis em [`ambientes.md`](ambientes.md); decisões em [`decisoes.md`](decisoes.md).

## 1. API HTTP (`src/app/api/`)

### 1.1 Convenções
- JSON em UTF-8; datas em ISO 8601 (UTC); IDs `cuid`.
- **Sucesso:** `{ "data": <payload> }` — `200 OK`, `201 Created` (criação), `202 Accepted` (processamento assíncrono), `204 No Content` (exclusão).
- **Erro:** `{ "error": { "code": "<CODIGO>", "message": "<texto>", "details": <opcional> } }`.

| HTTP | `code` | Uso |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Falha de validação Zod (`details` = issues) |
| 404 | `NOT_FOUND` | Recurso inexistente ou `shareToken` inválido/revogado |
| 409 | `CONFLICT` | Nome duplicado, transcrição já em andamento |
| 413 | `PAYLOAD_TOO_LARGE` | Upload acima de `MAX_UPLOAD_SIZE_MB` |
| 415 | `UNSUPPORTED_MEDIA` | Extensão/MIME não suportado ou domínio de URL não suportado |
| 422 | `PROVIDER_ERROR` | Falha em provider externo (transcrição, IA, yt-dlp) |
| 500 | `INTERNAL_ERROR` | Erro inesperado (sem stack trace na resposta) |

- **Paginação** (listas): query `page` (padrão 1) e `pageSize` (padrão 20, máx. 100); resposta `{ data: { items, total, page, pageSize } }`.

### 1.2 Rotas

| Fase | Método | Caminho | Descrição | Entrada | Saída (`data`) |
|---|---|---|---|---|---|
| 1 | GET | `/api/dashboard` | Dados do Dashboard | — | `{ recentCollections: CollectionDTO[], recentMedia: MediaFileDTO[], tags: TagDTO[], recentDownloads: DownloadJobDTO[] }` |
| 1 | GET | `/api/collections` | Lista coleções com contagem | — | `CollectionDTO[]` |
| 1 | POST | `/api/collections` | Cria coleção | `{ name, color? }` | `CollectionDTO` (201) |
| 1 | PATCH | `/api/collections/[id]` | Renomeia/altera cor | `{ name?, color? }` | `CollectionDTO` |
| 1 | DELETE | `/api/collections/[id]` | Exclui coleção (arquivos ficam sem coleção) | — | 204 |
| 1 | GET | `/api/media` | Lista/busca arquivos (também usado pelo `Ctrl+K`) | query `q?`, `collectionId?`, `tagIds?` (csv), `status?`, `page?`, `pageSize?` | Paginado de `MediaFileDTO` |
| 1 | POST | `/api/media` | Cria registro de mídia sem arquivo (rascunho, status `QUEUED`) | `{ title, collectionId?, tagIds?, sourceType?, sourceUrl?, originalName?, language?, translateTo?, diarization? }` | `MediaFileDTO` (201) |
| 1 | GET | `/api/media/[id]` | Detalhe do arquivo | — | `MediaFileDTO` |
| 1 | PATCH | `/api/media/[id]` | Renomeia, move de coleção, altera tags | `{ title?, collectionId?, tagIds? }` | `MediaFileDTO` |
| 1 | DELETE | `/api/media/[id]` | Exclui registro, segmentos e arquivo físico | — | 204 |
| 1 | GET | `/api/tags` | Lista tags | — | `TagDTO[]` |
| 1 | GET | `/api/downloads` | Lista jobs do Downloader (widget) | query `includeExpired?` | `DownloadJobDTO[]` |
| 2 | POST | `/api/media/upload` | Upload + início da transcrição | `multipart/form-data`: `file`, `settings` (JSON `TranscriptionSettings`) | `MediaFileDTO` (202) |
| 2 | POST | `/api/media/from-url` | Transcrição a partir de link | `{ url, settings: TranscriptionSettings }` | `MediaFileDTO` (202) |
| 2 | POST | `/api/media/[id]/transcribe` | (Re)inicia transcrição | `TranscriptionSettings` | `MediaFileDTO` (202) |
| 2 | GET | `/api/media/[id]/status` | Status para polling | — | `{ id, status, progress, errorMessage, stage?, steps?, logs? }` |
| 3 | GET | `/api/media/[id]/stream` | Streaming com HTTP `Range` | header `Range?` | bytes (`206 Partial Content` / `200`) |
| 3 | GET | `/api/media/[id]/transcript` | Segmentos ordenados | — | `TranscriptSegmentDTO[]` |
| 3 | PATCH | `/api/transcripts/[segmentId]` | Edita texto do segmento | `{ text?, translatedText? }` | `TranscriptSegmentDTO` |
| 3 | PATCH | `/api/media/[id]/speakers` | Renomeia falante em lote | `{ speakerId, speakerLabel }` | `{ updated: number }` |
| 3 | POST | `/api/media/[id]/export` | Gera arquivo de exportação | `ExportOptions` | arquivo binário (`Content-Disposition: attachment`) |
| 3 | GET | `/api/media/[id]/file` | Download da mídia original | — | arquivo binário |
| 3 | POST | `/api/media/[id]/share` | Gera (ou retorna) link público | — | `{ shareToken, shareUrl }` |
| 3 | DELETE | `/api/media/[id]/share` | Revoga link público | — | 204 |
| 3 | GET | `/api/share/[token]` | Dados públicos somente leitura | — | `{ media: PublicMediaDTO, segments: TranscriptSegmentDTO[] }` |
| 3 | GET | `/api/share/[token]/stream` | Streaming público com `Range` | header `Range?` | bytes |
| 4 | GET | `/api/media/[id]/summary` | Resumos existentes | — | `SummaryDTO[]` |
| 4 | POST | `/api/media/[id]/summary` | Gera/regenera resumo | `{ style: SummaryStyle }` | `SummaryDTO` |
| 4 | GET | `/api/media/[id]/chat` | Histórico do chat | — | `ChatMessageDTO[]` |
| 4 | POST | `/api/media/[id]/chat` | Envia pergunta | `{ question }` | `{ user: ChatMessageDTO, assistant: ChatMessageDTO }` |
| 4 | POST | `/api/media/[id]/chat/[messageId]/regenerate` | Regenera resposta do assistente | — | `ChatMessageDTO` |
| 4 | PATCH | `/api/media/[id]/chat/[messageId]` | Fixa/desafixa ao texto original | `{ isPinned, pinnedSegmentId? }` | `ChatMessageDTO` |
| 4 | POST | `/api/library/ask` | Pergunta sobre a biblioteca | `{ question, collectionId? }` | `{ answer, sources: { mediaFileId, segmentId, startMs, mediaTitle, excerpt }[] }` |
| 4 | POST | `/api/downloads/analyze` | Analisa URL | `{ url }` | `DownloadAnalysis` |
| 4 | POST | `/api/downloads` | Cria job de download | `{ url, format: "MP4" \| "MP3", quality }` | `DownloadJobDTO` (202) |
| 4 | GET | `/api/downloads/[id]/file` | Baixa arquivo (até `expiresAt`) | — | arquivo binário; `404` se expirado |
| 4 | DELETE | `/api/downloads/[id]` | Remove job e arquivo | — | 204 |

**Páginas ativas (Views):** `/`, `/files`, `/files/[id]`, `/collections`, `/collections/[id]`, `/recorder`, `/share/[token]` (pública, somente leitura).
*(Recursos removidos na limpeza para foco 100% local: `/downloader`, `/integrations`, `/api/downloads/*`, `/api/media/from-url`, `/api/library/ask`, `/api/media/[id]/summary`, `/api/media/[id]/chat/*`.)*

### 1.3 Tipos de Entrada Compartilhados
```ts
type TranscriptionSettings = {
  language: string | "auto";        // ISO 639-1 (ex.: "pt", "en") ou "auto"
  translateTo: string | null;       // null = "Nenhum"
  diarization: boolean;
  collectionId?: string | null;
  tagIds?: string[];
  title?: string;
};

type ExportOptions = {
  format: "docx" | "txt" | "md" | "pdf" | "srt" | "vtt"; // "xml" | "fcpxml" previstos (retornam 400 até implementados)
  includeTimestamps: boolean;   // Marcadores de Tempo
  includeSpeakers: boolean;     // ID do Falante
  includeSummary: boolean;      // Resumo da IA (usa o Summary mais recente, se existir)
  useTranslation: boolean;      // Versão Traduzida (usa translatedText quando houver)
};
```

## 2. Modelos de Dados — Prisma (`prisma/schema.prisma`)

Campos "enumerados" são `String` validados por Zod (portáveis entre SQLite e PostgreSQL — ver ADR-003). Valores permitidos:

| Domínio | Valores |
|---|---|
| `MediaSourceType` | `UPLOAD`, `URL`, `RECORDING` |
| `MediaStatus` | `QUEUED`, `PROCESSING`, `COMPLETED`, `ERROR` |
| `TranscriptionProviderName` | `deepgram`, `assemblyai`, `local`, `mock` |
| `SummaryStyle` | `SIMPLE`, `BY_SPEAKER`, `BY_FILE_TYPE` |
| `ChatRole` | `USER`, `ASSISTANT` |
| `DownloadPlatform` | `YOUTUBE`, `X`, `TIKTOK`, `INSTAGRAM` |
| `DownloadFormat` | `MP4`, `MP3` |
| `DownloadQuality` | `360p`, `480p`, `720p`, `1080p`, `1440p`, `2160p` (MP4); `audio` (MP3) |
| `DownloadStatus` | `QUEUED`, `PROCESSING`, `COMPLETED`, `ERROR`, `EXPIRED` |

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model Collection {
  id         String      @id @default(cuid())
  name       String      @unique
  color      String?
  isDefault  Boolean     @default(false)
  mediaFiles MediaFile[]
  createdAt  DateTime    @default(now())
  updatedAt  DateTime    @updatedAt
}

model Tag {
  id         String         @id @default(cuid())
  name       String         @unique
  color      String?
  isDefault  Boolean        @default(false)
  mediaFiles MediaFileTag[]
  createdAt  DateTime       @default(now())
}

model MediaFile {
  id               String              @id @default(cuid())
  title            String
  originalName     String?
  sourceType       String              // MediaSourceType
  sourceUrl        String?
  storagePath      String?             // relativo a STORAGE_DIR
  mimeType         String?
  sizeBytes        Int?
  durationSec      Float?
  status           String              @default("QUEUED")  // MediaStatus
  progress         Int                 @default(0)         // 0-100
  errorMessage     String?
  language         String              @default("auto")
  detectedLanguage String?
  translateTo      String?
  diarization      Boolean             @default(true)
  provider         String?             // TranscriptionProviderName usado
  shareToken       String?             @unique
  sharedAt         DateTime?
  collectionId     String?
  collection       Collection?         @relation(fields: [collectionId], references: [id], onDelete: SetNull)
  tags             MediaFileTag[]
  segments         TranscriptSegment[]
  summaries        Summary[]
  chatMessages     ChatMessage[]
  transcribedAt    DateTime?
  createdAt        DateTime            @default(now())
  updatedAt        DateTime            @updatedAt

  @@index([status])
  @@index([collectionId])
  @@index([createdAt])
}

model MediaFileTag {
  mediaFileId String
  tagId       String
  mediaFile   MediaFile @relation(fields: [mediaFileId], references: [id], onDelete: Cascade)
  tag         Tag       @relation(fields: [tagId], references: [id], onDelete: Cascade)

  @@id([mediaFileId, tagId])
}

model TranscriptSegment {
  id             String        @id @default(cuid())
  mediaFileId    String
  mediaFile      MediaFile     @relation(fields: [mediaFileId], references: [id], onDelete: Cascade)
  index          Int           // ordem do segmento (0..n)
  startMs        Int
  endMs          Int
  speakerId      String?       // ex.: "0", "1" (do provider); null sem diarização
  speakerLabel   String?       // nome editável (padrão "Falante 1")
  text           String
  translatedText String?
  confidence     Float?
  editedAt       DateTime?
  pinnedMessages ChatMessage[]

  @@unique([mediaFileId, index])
  @@index([mediaFileId, startMs])
}

model Summary {
  id          String    @id @default(cuid())
  mediaFileId String
  mediaFile   MediaFile @relation(fields: [mediaFileId], references: [id], onDelete: Cascade)
  style       String    // SummaryStyle
  content     String    // JSON serializado de SummaryContent
  provider    String
  model       String?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  @@unique([mediaFileId, style])
}

model ChatMessage {
  id              String             @id @default(cuid())
  mediaFileId     String
  mediaFile       MediaFile          @relation(fields: [mediaFileId], references: [id], onDelete: Cascade)
  role            String             // ChatRole
  content         String
  isPinned        Boolean            @default(false)
  pinnedSegmentId String?
  pinnedSegment   TranscriptSegment? @relation(fields: [pinnedSegmentId], references: [id], onDelete: SetNull)
  replyToId       String?            // resposta ASSISTANT aponta para a pergunta USER
  createdAt       DateTime           @default(now())

  @@index([mediaFileId, createdAt])
}

model DownloadJob {
  id            String    @id @default(cuid())
  url           String
  platform      String    // DownloadPlatform
  title         String?
  thumbnailUrl  String?
  durationSec   Float?
  format        String    // DownloadFormat
  quality       String    // DownloadQuality
  status        String    @default("QUEUED")  // DownloadStatus
  progress      Int       @default(0)
  filePath      String?   // relativo a STORAGE_DIR
  fileSizeBytes Int?
  errorMessage  String?
  createdAt     DateTime  @default(now())
  completedAt   DateTime?
  expiresAt     DateTime  // createdAt + DOWNLOAD_RETENTION_DAYS (padrão 7)

  @@index([status])
  @@index([expiresAt])
}
```

### 2.1 DTOs (resumo)
- `MediaFileDTO`: campos de `MediaFile` (sem `storagePath` absoluto) + `collection: { id, name } | null`, `tags: TagDTO[]`, `durationLabel` (`HH:MM:SS`), `isShared`.
- `CollectionDTO`: `{ id, name, color, isDefault, mediaCount, updatedAt }`. `TagDTO`: `{ id, name, color }`.
- `TranscriptSegmentDTO`: `{ id, index, startMs, endMs, speakerId, speakerLabel, text, translatedText, editedAt }`.
- `SummaryDTO`: `{ id, style, content: SummaryContent, provider, model, updatedAt }`, com `SummaryContent = { topics: string[]; keyPoints: string[]; nextSteps: string[]; sections?: { title: string; bullets: string[] }[] }` (`sections` = falantes em `BY_SPEAKER`, tipos de conteúdo em `BY_FILE_TYPE`).
- `ChatMessageDTO`: `{ id, role, content, isPinned, pinnedSegmentId, replyToId, createdAt }`.
- `DownloadJobDTO`: campos de `DownloadJob` + `expiresInHours`, `downloadUrl` (quando `COMPLETED`).
- `PublicMediaDTO`: `{ title, durationSec, mimeType, language, createdAt }` — sem IDs internos, coleção, tags ou caminhos.

## 3. Integrações Externas — Interfaces de Providers

### 3.1 Transcrição (`src/services/transcription/transcription.interface.ts`)
```ts
export type TranscriptionProviderName = "deepgram" | "assemblyai" | "local" | "mock";

export interface TranscriptionProgressEvent {
  percent?: number;           // 0..100 dentro da etapa de transcrição
  stage?: string;             // descrição humana do trecho/subetapa atual
  logLine?: string;           // linha de log ao vivo
}

export interface TranscriptionInput {
  audioPath: string;          // arquivo de áudio convertido (absoluto, local)
  mimeType: string;
  language: string | "auto";
  diarization: boolean;
  durationSec?: number | null;
  onProgress?: (event: TranscriptionProgressEvent) => void;
  signal?: AbortSignal;
}

export interface ProviderSegment {
  startMs: number;
  endMs: number;
  speakerId: string | null;
  text: string;
  confidence?: number;
}

export interface TranscriptionResult {
  detectedLanguage?: string;
  durationMs?: number;
  segments: ProviderSegment[];
}

export interface TranscriptionProvider {
  readonly name: TranscriptionProviderName;
  transcribe(input: TranscriptionInput): Promise<TranscriptionResult>;
}
```
- `transcription.factory.ts` resolve o provider por `TRANSCRIPTION_PROVIDER` (padrão `mock`); falta de chave obrigatória gera erro de configuração claro na inicialização do job.

| Provider | Integração | Diarização | Observações |
|---|---|---|---|
| `deepgram` (recomendado) | API HTTP pré-gravada | Nativa | Requer `DEEPGRAM_API_KEY` |
| `assemblyai` | API HTTP (upload + polling) | Nativa (`speaker_labels`) | Requer `ASSEMBLYAI_API_KEY` |
| `local` | Whisper via CLI local (`LOCAL_WHISPER_COMMAND`) | Não (todos os segmentos com `speakerId = null`) | Sem custo externo; mais lento |
| `mock` | Determinístico, sem rede | Simulada (2 falantes) | Padrão em dev e testes |

### 3.2 IA (`src/services/ai/ai.interface.ts`)
```ts
export type AiProviderName = "openai" | "gemini" | "mock";

export interface AiMessage { role: "system" | "user" | "assistant"; content: string; }

export interface AiProvider {
  readonly name: AiProviderName;
  generate(params: {
    messages: AiMessage[];
    responseFormat?: "text" | "json";
    temperature?: number;
  }): Promise<{ text: string; model: string }>;
}
```
- Consumidores: `translation.service.ts` (tradução de segmentos em lote), `summary.service.ts` (`SummaryContent` em JSON), `chat.service.ts` (contexto = segmentos com timestamps e falantes; instrução de responder **somente** com base na transcrição e declarar quando a informação não estiver presente).
- Transcrições longas são divididas em blocos (map-reduce) respeitando limite de contexto do modelo.

### 3.3 Downloader (`src/services/downloader/ytdlp.service.ts`)
```ts
export interface DownloadAnalysis {
  url: string;
  platform: "YOUTUBE" | "X" | "TIKTOK" | "INSTAGRAM";
  title: string;
  durationSec: number | null;
  thumbnailUrl: string | null;
  formats: { format: "MP4" | "MP3"; quality: string; hasAudio: boolean; estimatedSizeBytes?: number }[];
}

export interface MediaDownloader {
  analyze(url: string): Promise<DownloadAnalysis>;
  download(params: { url: string; format: "MP4" | "MP3"; quality: string; outputDir: string;
    onProgress?: (pct: number) => void }): Promise<{ filePath: string; sizeBytes: number }>;
}
```
- Domínios aceitos: `youtube.com`, `youtu.be`, `x.com`, `twitter.com`, `tiktok.com`, `instagram.com` (outros → `415 UNSUPPORTED_MEDIA`).
- Reutilizado pela rota `/api/media/from-url` (extração apenas de áudio para transcrição).
- Limpeza: `download.service.ts#cleanupExpired()` remove arquivos com `expiresAt < agora` e marca `status = EXPIRED` (executada em `GET /api/downloads` com throttling e via `npm run cleanup:downloads`).

### 3.4 Mídia (`src/services/media/ffmpeg.service.ts`)
- `probe(path) → { durationSec, mimeType, hasVideo }` e `toTranscriptionAudio(path) → path` (WAV/FLAC mono 16 kHz em `storage/tmp/`).

### 3.5 Exportação (`src/services/export/`)
```ts
export interface ExportGenerator {
  readonly format: ExportOptions["format"];
  readonly mimeType: string;
  readonly extension: string;
  generate(data: { media: MediaFileDTO; segments: TranscriptSegmentDTO[]; summary?: SummaryContent },
           options: ExportOptions): Promise<Buffer>;
}
```
- `.srt`/`.vtt` sempre incluem tempos (opção *Marcadores de Tempo* ignorada); demais formatos respeitam todas as opções.
