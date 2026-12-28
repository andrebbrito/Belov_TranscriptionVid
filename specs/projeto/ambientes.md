# Ambientes e Dependências — `Belov_TranscriptionVid`

> Ambientes, pré-requisitos e variáveis de ambiente usando apenas marcadores genéricos (`<valor>`). **Nunca** grave senhas, tokens, API keys, strings de conexão reais ou IPs/hosts internos. Arquitetura em [`projeto.md`](projeto.md); contratos de providers em [`contratos.md`](contratos.md).

## 1. Pré-requisitos
| Item | Versão | Uso |
|---|---|---|
| Git | qualquer recente | Versionamento (`git config user.name` preenchido) |
| Node.js | **20 LTS ou superior** | Runtime do Next.js, Prisma e scripts |
| npm | incluído no Node.js | Gerenciador de pacotes (`package-lock.json` versionado) |
| SQLite | embarcado via Prisma (arquivo local) | Banco do MVP — nenhum servidor necessário |
| FFmpeg | 6.x ou superior | Metadados e conversão de áudio. Se não estiver no `PATH`, usa `ffmpeg-static` ou `FFMPEG_PATH` |
| yt-dlp | versão recente (atualizar periodicamente) | Transcrição por link e Downloader. Windows: `winget install yt-dlp.yt-dlp` (instala também FFmpeg e Deno). Recomendado informar o caminho absoluto do `yt-dlp.exe` em `YTDLP_PATH`, pois o servidor só enxerga mudanças no `PATH` após reiniciar o terminal/IDE |
| Whisper CLI (opcional) | — | Apenas para `TRANSCRIPTION_PROVIDER=local` |

### 1.1 Versões principais fixadas (`package.json`)
| Pacote | Versão | Observação |
|---|---|---|
| `next` / `eslint-config-next` | 16.5.x | App Router, Turbopack; lint via `eslint .` (flat config) |
| `react` / `react-dom` | 19.x | — |
| `prisma` / `@prisma/client` | 6.19.x | Fixado na série 6 (mantém `url = env(...)` no schema e `prisma-client-js`); migração para 7+ exige `prisma.config.ts` |
| `typescript` | 5.9.x | — |
| `zod` | 4.x | — |
| `tailwindcss` | 4.x | Via `@tailwindcss/postcss` |
| `vitest` | 3.x | Testes em `tests/**/*.test.ts` |

## 2. Ambientes
| Ambiente | Finalidade | Observações |
|---|---|---|
| Local | Desenvolvimento e testes | `.env` (ignorado no Git) copiado de `.env.example`; SQLite em `prisma/dev.db`; providers `mock` por padrão |
| Homologação | Validação pré-produção | A definir (sem dados sensíveis) |
| Produção | Ambiente produtivo | A definir; previsto PostgreSQL (ver ADR-003) e storage persistente |

### 2.1 Setup local
1. `npm install`
2. Copiar `.env.example` para `.env` e preencher apenas as chaves dos providers que serão usados.
3. `npm run db:push` e `npm run db:seed`
4. `npm run dev` → `http://localhost:3000`

### 2.2 Itens ignorados no Git
`node_modules/`, `.next/`, `.env` e `.env.*` (exceto `.env.example`), `prisma/*.db` e `prisma/*.db-journal`, `storage/`, `coverage/`, além das regras obrigatórias de `specs/tarefas/concluidas/`.

## 3. Variáveis de Ambiente (Referência `.env.example`)
| Variável | Obrigatória | Exemplo / Marcador | Descrição |
|---|:---:|---|---|
| `DATABASE_URL` | Sim | `file:./dev.db` | Conexão Prisma (SQLite local; em PostgreSQL usar `<string-de-conexao>`) |
| `APP_URL` | Sim | `http://localhost:3000` | URL base usada para montar links `/share/[token]` |
| `STORAGE_DIR` | Não | `./storage` | Raiz dos arquivos de mídia (`media/`, `downloads/`, `tmp/`) |
| `MAX_UPLOAD_SIZE_MB` | Não | `2048` | Limite de upload (excedeu → `413`) |
| `TRANSCRIPTION_PROVIDER` | Não | `mock` | `deepgram` \| `assemblyai` \| `local` \| `mock` |
| `TRANSCRIPTION_CONCURRENCY` | Não | `2` | Jobs de transcrição simultâneos na fila em processo |
| `DEEPGRAM_API_KEY` | Se `deepgram` | `<sua-chave>` | Chave da API Deepgram |
| `DEEPGRAM_MODEL` | Não | `<modelo-deepgram>` | Modelo Deepgram (padrão definido no provider) |
| `ASSEMBLYAI_API_KEY` | Se `assemblyai` | `<sua-chave>` | Chave da API AssemblyAI |
| `LOCAL_WHISPER_COMMAND` | Se `local` | `<caminho-do-executavel-whisper>` | Executável Whisper local |
| `LOCAL_WHISPER_MODEL` | Não | `base` | Modelo do Whisper local |
| `AI_PROVIDER` | Não | `mock` | `openai` \| `gemini` \| `mock` (resumo, chat, tradução) |
| `OPENAI_API_KEY` | Se `openai` | `<sua-chave>` | Chave da API OpenAI |
| `OPENAI_MODEL` | Não | `<modelo-openai>` | Modelo OpenAI |
| `GEMINI_API_KEY` | Se `gemini` | `<sua-chave>` | Chave da API Google Gemini |
| `GEMINI_MODEL` | Não | `<modelo-gemini>` | Modelo Gemini |
| `FFMPEG_PATH` | Não | `<caminho-do-ffmpeg>` | Sobrescreve FFmpeg do `PATH`/`ffmpeg-static` |
| `YTDLP_PATH` | Não | `<caminho-do-yt-dlp>` | Sobrescreve yt-dlp do `PATH` |
| `DOWNLOAD_RETENTION_DAYS` | Não | `7` | Dias até `expiresAt` dos jobs do Downloader |

- Todas as variáveis são validadas por Zod em `src/lib/env.ts`; chaves de API são lidas **somente no servidor** e nunca recebem prefixo `NEXT_PUBLIC_`.
- Com os valores padrão (`mock`), o sistema roda de ponta a ponta sem nenhuma chave externa.
