# AGENTS.md — Diretrizes Gerais do Projeto

> **Fonte única de verdade** para todos os agentes de IA (Claude, Gemini e demais assistentes) que atuam neste repositório.
> Os arquivos [`CLAUDE.md`](CLAUDE.md) e [`GEMINI.md`](GEMINI.md) na raiz apontam para este documento.

## 1. Gestão de Especificações e Tarefas (Obrigatório)
- Este projeto adota a skill **`Belov_skill_specs-gestao-tarefas`** (fonte única em [`.agent/skills/Belov_skill_specs-gestao-tarefas/SKILL.md`](.agent/skills/Belov_skill_specs-gestao-tarefas/SKILL.md)).
- A pasta `specs/` é a fonte única de verdade para especificações (`specs/projeto/`), fila de tarefas (`specs/tarefas/pendentes/`) e auditoria em HTML (`specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM-DD.html`).
- **Protocolo obrigatório:** `Planejar -> Aprovar -> Executar`. Nenhuma alteração no projeto ocorre sem tarefa planejada em `specs/tarefas/pendentes/` e aprovação explícita (`Posso executar?`).
- **Log único:** o único log de atividades do projeto é `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM-DD.html` (não criar logs paralelos como `ProjectLog/`).
- **Segurança (LGPD):** nunca registrar senhas, tokens, chaves de API, IPs/hosts internos ou dados sensíveis em `specs/` ou arquivos de instruções.

## 2. Contexto e Convenções do Projeto
- Consulte [`specs/projeto/projeto.md`](specs/projeto/projeto.md) para visão geral, arquitetura e comandos principais.
- Consulte [`specs/projeto/contratos.md`](specs/projeto/contratos.md), [`specs/projeto/ambientes.md`](specs/projeto/ambientes.md) e [`specs/projeto/decisoes.md`](specs/projeto/decisoes.md) antes de propor alterações estruturais.

## 3. Subagentes do Projeto (quando aplicável)
- Nenhum subagente específico configurado até o momento em `.claude/agents/` ou `.agent/agents/`.
- Todo subagente futuro deve respeitar este `AGENTS.md` e a skill `Belov_skill_specs-gestao-tarefas`.
