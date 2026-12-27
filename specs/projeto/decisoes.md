# Registro de Decisões — `Belov_TranscriptionVid`

> Registre aqui decisões técnicas e de negócio relevantes (estilo ADR), mantendo histórico cronológico.

## ADR-001 — Adoção da estrutura `specs/` e protocolo `Planejar -> Aprovar -> Executar`
- **Data:** `27/12/2026`
- **Status:** Aceita
- **Contexto:** Garantir continuidade entre sessões e entre múltiplos agentes (Claude e Gemini), mantendo especificações, fila de tarefas e auditoria em HTML versionadas em arquivos.
- **Decisão:** Adotar a skill `Belov_skill_specs-gestao-tarefas` com fonte única de especificações em `specs/projeto/`, fila cronológica em `specs/tarefas/pendentes/` e auditoria em `specs/tarefas/registros/`.
- **Consequências:** Toda alteração no projeto passa por planejamento, aprovação explícita (`Posso executar?`) e registro de auditoria.

## ADR-002 — Next.js App Router Full-Stack em camada única com separação MVC + Services
- **Data:** `27/12/2026`
- **Status:** Aceita
- **Contexto:** O produto combina UI rica (Dashboard, Workspace com player sincronizado, gravação no navegador) e back-end com processamento de mídia e integrações externas. Manter front e back em repositórios/linguagens separados aumentaria o custo de setup, deploy e manutenção para o tamanho atual do time.
- **Decisão:** Usar **Next.js (App Router) com TypeScript** como aplicação única, com Route Handlers em `src/app/api/` e separação rigorosa em camadas: **Views** (`src/app/`, `src/components/`), **Controllers** (`src/controllers/`, validação Zod e resposta HTTP padronizada), **Models** (`src/models/`, único acesso ao Prisma) e **Services** (`src/services/`, integrações e regras). Route Handlers apenas delegam aos Controllers. UI com Tailwind CSS; testes com Vitest. Detalhes em [`projeto.md`](projeto.md), Seção 2.
- **Alternativas consideradas:** front React + API Python/FastAPI (duas linguagens, dois deploys); NestJS + SPA (mais cerimônia sem ganho no MVP).
- **Consequências:** Um único `npm run build`/deploy e tipos compartilhados entre front e back. Processamento pesado (FFmpeg, yt-dlp, transcrição) roda no processo Node.js — exige runtime Node (não Edge) e servidor com estado/disco persistente; não é compatível com hospedagem puramente serverless sem adaptar a fila (evolução prevista: worker separado com Redis/BullMQ).

## ADR-003 — Prisma ORM + SQLite no MVP, pronto para PostgreSQL
- **Data:** `27/12/2026`
- **Status:** Aceita
- **Contexto:** O MVP é local e de usuário único, mas o modelo de dados (mídias, segmentos, resumos, chat, downloads) deve evoluir para produção sem retrabalho.
- **Decisão:** Usar **Prisma ORM** com **SQLite** (`DATABASE_URL=file:./dev.db`) no MVP. Para manter portabilidade, campos enumerados são `String` validados por Zod (valores listados em [`contratos.md`](contratos.md), Seção 2), JSON estruturado é armazenado como `String` serializada e não se usam recursos específicos do SQLite. Sincronização de schema com `prisma db push` no MVP; `prisma migrate` passa a ser obrigatório ao adotar PostgreSQL.
- **Alternativas consideradas:** PostgreSQL desde o início (exige servidor no setup local); Drizzle ORM (menor maturidade de tooling no time).
- **Consequências:** Setup local sem servidor de banco. Migração para PostgreSQL requer apenas trocar `provider`/`DATABASE_URL` e gerar migrations. SQLite limita escrita concorrente — aceitável para fila em processo com concorrência baixa (`TRANSCRIPTION_CONCURRENCY`).

## ADR-004 — Padrão Strategy/Provider para transcrição e diarização (Deepgram recomendado)
- **Data:** `27/12/2026`
- **Status:** Aceita
- **Contexto:** Serviços de transcrição variam em custo, qualidade, suporte a diarização e privacidade; é preciso rodar o sistema sem chaves (dev/testes) e trocar de fornecedor sem alterar Controllers ou UI.
- **Decisão:** Definir a interface `TranscriptionProvider` em TypeScript ([`contratos.md`](contratos.md), Seção 3.1) com implementações `deepgram`, `assemblyai`, `local` (Whisper) e `mock`, selecionadas por `TRANSCRIPTION_PROVIDER` via `transcription.factory.ts`. **Deepgram é o provider recomendado** para uso real (diarização nativa, timestamps por palavra, boa relação custo/latência); `mock` é o padrão em desenvolvimento e testes. O mesmo padrão é aplicado à IA (`AiProvider`: `openai`, `gemini`, `mock`) para resumo, chat e tradução.
- **Alternativas consideradas:** integração direta com um único fornecedor (acoplamento e lock-in); apenas Whisper local (sem diarização nativa e lento sem GPU).
- **Consequências:** Novos providers são adicionados implementando a interface e registrando na factory. Os segmentos são normalizados (`startMs`, `endMs`, `speakerId`, `text`) antes da persistência, isolando o restante do sistema das diferenças entre APIs. Provider `local` não oferece diarização. Áudio enviado a providers externos sai do ambiente local — o usuário deve escolher `local`/`mock` para conteúdo sensível (LGPD).

## ADR-005 — Grounding do chat por citações de trecho e provider de IA `mock` extrativo
- **Data:** `27/12/2026`
- **Status:** Aceita
- **Contexto:** O chat precisa responder somente com base na transcrição e permitir "Fixar ao texto original"; o sistema também deve funcionar de ponta a ponta sem chaves de API (dev/testes).
- **Decisão:** O contexto enviado ao modelo numera cada trecho (`[#n MM:SS] Falante: texto`) e o prompt exige citar `[#n]` e declarar quando a informação não está presente. Transcrições acima de ~24 mil caracteres usam map-reduce no resumo e seleção de trechos por relevância de palavras-chave no chat. Com `AI_PROVIDER=mock`, resumo e chat são **extrativos e determinísticos** (trechos reais da transcrição, sem texto inventado); a pergunta à biblioteca busca candidatos por termo no banco e ranqueia em memória.
- **Alternativas consideradas:** embeddings/vetor (exige infraestrutura extra no MVP); mock com texto fixo (não testaria o fluxo de grounding).
- **Consequências:** Citações viram atalhos clicáveis na UI e definem o trecho fixado. A busca da biblioteca é lexical (sem sinônimos); evolução prevista para busca semântica.

