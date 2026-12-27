# AGENTS.md — Diretrizes Gerais do Projeto

> **Fonte única de verdade** para todos os agentes de IA (Claude, Gemini e demais assistentes) que atuam neste repositório.
> Os arquivos [`CLAUDE.md`](CLAUDE.md) e [`GEMINI.md`](GEMINI.md) na raiz apontam para este documento.

## 1. Harness Belov Engenharia e Isolamento do Produto em `App/` (Obrigatório)
- **Harness na raiz:** tudo o que está na pasta raiz deste projeto (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.agent/`, `.claude/`, `specs/`, `img/`, `.gitignore`) é um **Harness criado pela Belov Engenharia** para padronizar o desenvolvimento de **aplicações, rotinas, planilhas, documentos ou qualquer tarefa** usando **Gemini** ou **Claude**.
- **Três arquivos de agentes obrigatórios na raiz:** manter sempre presentes e alinhados `AGENTS.md`, `CLAUDE.md` e `GEMINI.md` na raiz do projeto.
- **Tudo gerado pela IA vai dentro de `App/`:** todo produto ou entregável gerado pela IA (aplicações, código-fonte, testes, rotinas, scripts do produto, planilhas, documentos, configurações e assets) **DEVE** ser criado exclusivamente dentro da pasta `App/` na raiz do projeto.
- **Independência total do produto e replicação de itens em comum:** todo o conteúdo de `App/` deve ser **100% autocontido e independente do Harness**, podendo ser copiado, compactado ou implantado isoladamente sem depender de nenhum arquivo externo em `../`. **Mesmo que algum arquivo ou recurso seja em comum com o Harness** (por exemplo, `logobelov.png`, `.gitignore`, `README.md`, templates ou configurações), ele **DEVE ser replicado dentro de `App/`** — nunca referenciado por caminho relativo para fora de `App/`.

## 2. Gestão de Especificações e Tarefas (Obrigatório)
- Este projeto adota a skill **`Belov_skill_specs-gestao-tarefas`** (fonte única em [`.agent/skills/Belov_skill_specs-gestao-tarefas/SKILL.md`](.agent/skills/Belov_skill_specs-gestao-tarefas/SKILL.md)).
- A pasta `specs/` é a fonte única de verdade para especificações (`specs/projeto/`), fila de tarefas (`specs/tarefas/pendentes/`) e auditoria mensal em HTML (`specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM.html`, agrupada por dia).
- **Protocolo obrigatório:** `Planejar -> Aprovar -> Executar`. Nenhuma alteração no projeto ocorre sem tarefa planejada em `specs/tarefas/pendentes/` e aprovação explícita (`Posso executar?`).
- **Log único (mensal):** o único log de atividades do projeto é `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM.html` (um arquivo por mês agrupado por dia; não criar arquivos por dia nem logs paralelos como `ProjectLog/`).
- **Limpeza de `concluidas/` no commit:** sempre que fizer commit, validar `data-tarefa` no HTML mensal e deletar os arquivos `.md` de `specs/tarefas/concluidas/` (preservando `.gitkeep`).
- **Segurança (LGPD):** nunca registrar senhas, tokens, chaves de API, IPs/hosts internos ou dados sensíveis em `specs/` ou arquivos de instruções.

## 3. Contexto e Convenções do Projeto
- Consulte [`specs/projeto/projeto.md`](specs/projeto/projeto.md) para visão geral, arquitetura e comandos principais.
- Consulte [`specs/projeto/contratos.md`](specs/projeto/contratos.md), [`specs/projeto/ambientes.md`](specs/projeto/ambientes.md) e [`specs/projeto/decisoes.md`](specs/projeto/decisoes.md) antes de propor alterações estruturais.

## 4. Subagentes do Projeto (quando aplicável)
- Nenhum subagente específico configurado até o momento em `.claude/agents/` ou `.agent/agents/`.
- Todo subagente futuro deve respeitar este `AGENTS.md`, o isolamento do produto em `App/` e a skill `Belov_skill_specs-gestao-tarefas`.
