# Registro de Decisões — `<Nome do Projeto>`

> **Modelo base (`specs/projeto/decisoes.md`):** registre aqui decisões técnicas e de negócio relevantes (estilo ADR), mantendo histórico cronológico.

## ADR-001 — Adoção do Harness Belov Engenharia (`specs/`), 3 agentes na raiz e isolamento do produto em `App/`
- **Data:** `<DD/MM/YYYY>`
- **Status:** Aceita
- **Contexto:** Garantir continuidade entre sessões e entre múltiplos agentes (Claude e Gemini), mantendo especificações, fila de tarefas e auditoria versionadas em arquivos na raiz (Harness Belov Engenharia) sem acoplar o produto entregue ao Harness.
- **Decisão:** Adotar a skill `Belov_skill_specs-gestao-tarefas` mantendo `AGENTS.md`, `CLAUDE.md` e `GEMINI.md` na raiz, fonte única de especificações em `specs/projeto/`, fila cronológica em `specs/tarefas/pendentes/`, auditoria mensal em `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM.html` (agrupada por dia) e **todo produto gerado pela IA isolado e independente dentro de `App/`** (replicando dentro de `App/` qualquer recurso em comum com o Harness).
- **Consequências:** Toda alteração no projeto passa por planejamento, aprovação explícita (`Posso executar?`) e registro de auditoria em HTML, enquanto `App/` permanece 100% portável e independente do Harness.
