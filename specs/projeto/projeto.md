# Projeto — `Belov_TranscriptionVid`

## 1. Visão Geral
- **Nome:** `Belov_TranscriptionVid` (nome de exibição: **Belov TranscriptionVid**)
- **Objetivo:** Plataforma web de **biblioteca de conhecimento a partir de áudio e vídeo**: recebe mídia por upload, link ou gravação ao vivo; transcreve com timestamps, diarização de falantes e tradução opcional; permite editar, exportar e compartilhar a transcrição; gera resumos e responde perguntas com IA; e oferece um downloader de mídia com retenção de 7 dias. A experiência de uso (UX) é **inspirada no Clipto**, sem reaproveitar marca, textos proprietários ou assets de terceiros.
- **Público-alvo:** uso interno Belov (MVP local, usuário único — ver Seção 6).
- **Stack principal (ver ADR-002, ADR-003, ADR-004 em [`decisoes.md`](decisoes.md)):**
  - **Linguagem:** TypeScript (camada única front + back).
  - **Framework:** Next.js (App Router) com Route Handlers em `src/app/api/`.
  - **UI:** React + Tailwind CSS.
  - **Persistência:** Prisma ORM + SQLite (MVP), schema portável para PostgreSQL.
  - **Validação:** Zod (entrada de Controllers e variáveis de ambiente).
  - **Mídia:** FFmpeg (`fluent-ffmpeg` + `ffmpeg-static` como fallback) e `yt-dlp` (`yt-dlp-wrap`).
  - **Transcrição:** padrão Strategy/Provider — `deepgram` (recomendado), `assemblyai`, `local` (Whisper), `mock`.
  - **IA (resumo, chat, tradução):** abstração multi-provider — `openai`, `gemini`, `mock`.
  - **Exportação:** `docx` (Word), `pdf-lib` (PDF), geradores próprios para `.txt`, `.md`, `.srt`, `.vtt`.
  - **Testes:** Vitest.

## 2. Arquitetura — MVC em Camada Única + Services
Fluxo obrigatório de dependência (nunca no sentido inverso):

```text
View (src/app/**/page.tsx, src/components/)
   │  fetch HTTP
   ▼
Route Handler (src/app/api/**/route.ts)   ← apenas recebe Request e delega
   ▼
Controller (src/controllers/)             ← valida (Zod), orquestra, padroniza resposta HTTP
   ▼                         ▼
Service (src/services/)    Model (src/models/)   ← Services: regras/integrações externas; Models: único acesso ao Prisma
   ▼                         ▼
Providers externos         Prisma Client (src/lib/db.ts) → SQLite
```

Regras:
1. **Route Handlers** não contêm regra de negócio nem acessam Prisma: apenas chamam um método de Controller.
2. **Controllers** validam entrada com Zod, chamam Models/Services e retornam o envelope padrão (ver [`contratos.md`](contratos.md), Seção 1.1).
3. **Models** são a **única** camada que importa o Prisma Client.
4. **Services** encapsulam FFmpeg, yt-dlp, providers de transcrição/IA, exportação e o pipeline assíncrono; não conhecem `Request`/`Response`.
5. **Server Components** podem chamar Controllers/Models diretamente para renderização inicial; mutações do cliente passam sempre pela API.
6. Segredos (`*_API_KEY`) só são lidos no servidor via `src/lib/env.ts`; nunca expostos com prefixo `NEXT_PUBLIC_`.

## 3. Estrutura de Pastas
Todo o produto gerado pela IA reside de forma 100% autocontida dentro de `App/` na raiz do repositório (isolado do Harness Belov Engenharia):

```text
Belov_TranscriptionVid/
├── AGENTS.md / CLAUDE.md / GEMINI.md   # Diretrizes para agentes (AGENTS.md é a fonte única)
├── .agent/skills/ · .claude/skills/    # Skills do projeto
├── img/logobelov.png                   # Logo usado nos registros HTML
├── specs/                              # Especificação viva, fila de tarefas e auditoria (sem código)
└── App/                                # Aplicação Next.js 100% autocontida
    ├── .gitignore                      # Regras locais da aplicação
    ├── .env.example                    # Variáveis esperadas (sem segredos) — ver ambientes.md
    ├── package.json · tsconfig.json · next.config.ts · postcss.config.mjs · eslint.config.mjs · vitest.config.ts
    ├── prisma/
    │   ├── schema.prisma               # Schema (ver contratos.md, Seção 2)
    │   └── seed.ts                     # Coleções e tags padrão
    ├── storage/                        # Arquivos de mídia locais (ignorado no Git)
    │   ├── media/                      # Uploads, gravações e mídia baixada para transcrição
    │   ├── downloads/                  # Saídas do Downloader (expiram em 7 dias)
    │   └── tmp/                        # Áudio convertido / arquivos intermediários
    ├── public/                         # Assets estáticos públicos (logobelov.png usado na Sidebar)
    ├── scripts/cleanup-downloads.ts    # Rotina `npm run cleanup:downloads`
    ├── tests/                          # Testes Vitest (espelham src/)
    └── src/
    ├── app/                            # VIEWS + ROTAS (App Router)
    │   ├── layout.tsx                  # Shell (AppChrome): Sidebar, busca Ctrl+K, widget Lista de Downloads (ocultos em /share/*)
    │   ├── page.tsx                    # Dashboard "Sua biblioteca de conhecimento"
    │   ├── files/page.tsx              # Todos os arquivos
    │   ├── files/[id]/page.tsx         # Workspace da transcrição
    │   ├── collections/page.tsx        # Coleções (e /collections/[id])
    │   ├── recorder/page.tsx           # Anotador de reuniões / gravação ao vivo
    │   ├── downloader/page.tsx         # Downloader de mídia
    │   ├── integrations/page.tsx       # Integrações / MCP (placeholder no MVP)
    │   ├── share/[token]/page.tsx      # Página pública somente leitura
    │   └── api/                        # Route Handlers (ver contratos.md, Seção 1)
    ├── components/                     # Componentes de UI reutilizáveis
    │   ├── layout/                     # AppChrome, Sidebar, SearchModal, DownloadsWidget
    │   ├── dashboard/                  # QuickStartGrid, CollectionsGrid, MediaIngest, FilesBrowser, LibraryAskBar
    │   ├── media/                      # TranscriptionSettingsModal, Recorder
    │   ├── workspace/                  # Workspace (contexto useWorkspace), MediaPlayer, TranscriptView, ExportModal, ShareModal,
    │   │                               # StatusPoller, PublicTranscript, SummaryPanel, ChatPanel
    │   ├── downloader/                 # DownloaderView (análise da URL, seletor de formato e lista de jobs)
    │   └── ui/                         # Botões, modais, pills, tabelas genéricas
    ├── controllers/                    # CONTROLLERS
    │   ├── dashboard.controller.ts · media.controller.ts · collection.controller.ts · tag.controller.ts
    │   ├── transcript.controller.ts · export.controller.ts · share.controller.ts
    │   ├── ai.controller.ts (summaryController, chatController, libraryController) · download.controller.ts
    ├── models/                         # MODELS (único acesso ao Prisma)
    │   ├── mediaFile.model.ts · collection.model.ts · tag.model.ts · transcriptSegment.model.ts
    │   ├── summary.model.ts · chatMessage.model.ts · downloadJob.model.ts
    ├── services/                       # SERVICES (regras e integrações)
    │   ├── media/ffmpeg.service.ts     # Metadados (duração) e conversão de áudio; stream.service.ts (HTTP Range)
    │   ├── downloader/ytdlp.service.ts # Análise e download por URL; download.service.ts (jobs + limpeza)
    │   ├── transcription/              # transcription.interface.ts, transcription.factory.ts, pipeline.service.ts,
    │   │                               # deepgram.provider.ts, assemblyai.provider.ts, local-whisper.provider.ts, mock.provider.ts
    │   ├── ai/                         # ai.interface.ts, ai.factory.ts, providers.ts (OpenAI, Gemini, mock), transcript-context.ts,
    │   │                               # translation.service.ts, summary.service.ts, chat.service.ts (chat + biblioteca)
    │   └── export/                     # export.service.ts, export.interface.ts, export.helpers.ts, docx/pdf/text generators
    └── lib/                            # Infraestrutura compartilhada
        ├── db.ts                       # Singleton do Prisma Client
        ├── env.ts                      # Leitura/validação Zod das variáveis de ambiente
        ├── storage.ts                  # Caminhos seguros em STORAGE_DIR (anti path traversal); sanitização/MIME na Fase 2
        ├── http.ts                     # Envelope de resposta, AppError e mapeamento de erros (Zod/Prisma)
        ├── time.ts                     # Formatação de duração/timestamps/expiração
        ├── constants.ts                # Status, idiomas, extensões suportadas, cores
        ├── dto.ts                      # Tipos dos DTOs da API (contratos.md, Seção 2.1)
        ├── url.ts                      # Detecção de plataforma por URL e utilitários de nome de arquivo
        ├── range.ts                    # Parser de header HTTP Range e Content-Disposition (RFC 5987)
        ├── api-client.ts               # fetch do cliente que desembrulha o envelope { data } / { error }
        └── validators/                 # Schemas Zod (collection, media, transcript, download, ai)
```

## 4. Módulos Funcionais

### 4.1 Shell e Dashboard (Fase 1)
- **Sidebar:** logo Belov TranscriptionVid; Pesquisa Global (`Ctrl+K`, modal sobre títulos e texto das transcrições); **Início**; **Agentes** (*Anotador de reuniões* → `/recorder`, *Downloader de mídia* → `/downloader`); **Recursos** (*Todos os arquivos* → `/files`, *Coleções* → `/collections`, *Integrações/MCP* → `/integrations`).
- **Dashboard (`/`):** cabeçalho *"Sua biblioteca de conhecimento"* e barra *"Use suas gravações com IA"* (perguntas sobre a biblioteca — Fase 4).
  - **Começar** — 11 atalhos: Transcrever arquivo · Transcrever link · Gravar áudio · Anotador de reuniões · Baixar vídeo · Baixar áudio MP3 · Gerar legendas (SRT/VTT) · Resumir com IA · Perguntar à IA · Traduzir transcrição · Nova coleção.
  - **Coleções recentes** — cards com contagem de arquivos, menu `...` (renomear/excluir) e modal `+ Adicionar coleção`.
  - **Arquivos recentes** — Dropzone com abas *Upload / Link / Microfone*; filtro por tags (pills); tabela: Nome, Coleção, Duração (`HH:MM:SS`), Status, Data de criação, Ação (**Ver** + menu `...`).
  - **Modal de Configurações de Transcrição** — idioma de origem (ou `auto`), tradução (*Nenhum* ou idioma destino), diarização (on/off), coleção, tags, botão *"Iniciar transcrição"*.
  - **Widget Lista de Downloads** — flutuante no canto inferior direito, com tempo restante até a expiração (7 dias).
  - **Comportamento na Fase 1:** o Modal registra o item via `POST /api/media` com status `QUEUED` e as preferências de transcrição; o envio do arquivo e o processamento passam a ocorrer na Fase 2 (`/api/media/upload`, `/api/media/from-url`). A barra de IA aparece desabilitada ("Em breve") até a Fase 4. `/files/[id]` exibe os metadados do arquivo até o Workspace da Fase 3; `/recorder`, `/downloader` e `/integrations` são páginas-base.
- **Coleções padrão (seed):** *Debate*, *Interview*, *Learning*, *Consultation*, *Support Call*, *Vlog*.
- **Tags padrão (seed):** *Reunião*, *Entrevista*, *Aula*, *Podcast*, *Atendimento*, *Importante*, *Revisar*.

### 4.2 Ingestão e Pipeline de Transcrição (Fase 2)
- **Entradas:** Upload local (`.mp3`, `.wav`, `.m4a`, `.mp4`, `.mov`, `.avi`, `.webm`); Link (YouTube, X/Twitter, TikTok, Instagram via `yt-dlp`); Gravação no navegador (`MediaRecorder`, medidor de nível, cronômetro, *"Salvar e transcrever"*).
- **Pipeline assíncrono** (`pipeline.service.ts`): extrai duração (FFmpeg) → converte para áudio mono → chama o provider configurado → traduz (opcional) → persiste `TranscriptSegment`.
- **Ciclo de status:** `QUEUED` (*Na fila*) → `PROCESSING` (*Processando*) → `COMPLETED` (*Concluído*) | `ERROR` (*Erro*). O Dashboard acompanha por polling controlado de `GET /api/media/[id]/status`.
- Fila em processo (in-memory, concorrência configurável); ao reiniciar o servidor, itens em `PROCESSING` voltam a `QUEUED`.

### 4.3 Workspace, Exportação e Compartilhamento (Fase 3)
- **Workspace (`/files/[id]`):** player de áudio/vídeo com streaming HTTP `Range`; clique no timestamp posiciona o player; destaque do segmento ativo; edição inline de texto; renomeação de falante em lote por `speakerId`.
- **Exportação:** `.docx`, `.txt`, `.md`, `.pdf`, `.srt`, `.vtt` com opções *Marcadores de Tempo*, *ID do Falante*, *Resumo da IA*, *Versão Traduzida*; interface preparada para `.xml`/`.fcpxml`; download da mídia original.
- **Compartilhamento:** geração/revogação de `shareToken`; botão *"COPIAR LINK"*; página `/share/[token]` somente leitura (player + transcrição sincronizados, sem ações de edição).
- **Regras de implementação:** o Workspace só exibe player/transcrição quando o status é `COMPLETED` (em `QUEUED`/`PROCESSING` a página se atualiza automaticamente); apenas mídias `COMPLETED` podem ser compartilhadas (`409` caso contrário); a página pública é renderizada sem Sidebar e sem widget de downloads; o PDF usa fontes padrão (WinAnsi) e substitui por `?` caracteres não suportados (ex.: CJK).

### 4.4 IA e Downloader de Mídia (Fase 4)
- **Resumo:** estilos `SIMPLE` (*Visão geral simples*), `BY_SPEAKER` (*Por falante*), `BY_FILE_TYPE` (*Por tipo de arquivo*), contendo tópicos, pontos-chave e próximos passos; botão copiar.
- **Chat:** grounding estrito nos segmentos da transcrição atual; ações **Copiar**, **Regenerar** e **Fixar ao texto original** (vínculo com segmento).
- **Pergunta à biblioteca:** barra *"Use suas gravações com IA"* no Dashboard.
- **Downloader (`/downloader`):** análise da URL (metadados, thumbnail, formatos); Vídeo MP4 `360p`, `480p`, `720p`, `1080p`, `1440p` (2K), `2160p` (4K) com áudio, e Áudio MP3 alta qualidade; execução assíncrona; arquivos disponíveis por 7 dias e removidos pela rotina de limpeza (histórico mantido com status `EXPIRED`).
- **Regras de implementação:** citações `[#n]` nas respostas do chat viram atalhos clicáveis para o trecho; "Fixar ao texto original" usa o primeiro trecho citado (ou o mais relevante); regenerar uma resposta desfaz a fixação; links de fontes da biblioteca abrem `/files/[id]?t=<ms>`; o Downloader só oferece resoluções até a maior altura reportada pela fonte; jobs interrompidos por reinício voltam à fila; o widget consulta a cada 3 s enquanto houver download em andamento. Com `AI_PROVIDER=mock` o resumo e o chat são extrativos e determinísticos (ADR-005).

### 4.5 Convenções de Tempo
- Persistência em **milissegundos** (`startMs`, `endMs`) e duração de mídia em **segundos** (`durationSec`).
- Exibição: duração `HH:MM:SS`; timestamps `MM:SS` (mídia < 1h) ou `HH:MM:SS`; SRT `HH:MM:SS,mmm`; VTT `HH:MM:SS.mmm`.

## 5. Índice de Documentos em `specs/projeto/`
- [`projeto.md`](projeto.md) — Identidade, visão geral, arquitetura, estrutura de pastas e módulos.
- [`contratos.md`](contratos.md) — Rotas da API, schema Prisma, interfaces de providers (transcrição, IA, downloader, exportação).
- [`ambientes.md`](ambientes.md) — Pré-requisitos, ambientes e variáveis de ambiente (sem segredos).
- [`decisoes.md`](decisoes.md) — Registro histórico de decisões (ADRs).

## 6. Fora de Escopo do MVP
- Autenticação e multiusuário (MVP local, usuário único; links `/share/[token]` são a única forma de acesso externo).
- Armazenamento em nuvem (S3 etc.) e filas distribuídas (Redis/BullMQ) — previstos como evolução.
- Integrações/MCP: apenas página placeholder.

## 7. Comandos Principais
| Ação | Comando |
|---|---|
| Instalar dependências | `npm install` |
| Criar/sincronizar banco | `npm run db:push` (`prisma db push`) |
| Popular dados padrão | `npm run db:seed` |
| Executar localmente | `npm run dev` (http://localhost:3000) |
| Checagem de tipos | `npm run typecheck` (`tsc --noEmit`) |
| Lint | `npm run lint` |
| Testes | `npm test` (Vitest) |
| Build de produção | `npm run build` e `npm start` |
| Limpar downloads expirados | `npm run cleanup:downloads` |
