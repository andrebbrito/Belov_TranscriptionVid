# Registro de Decisões — `<Nome do Projeto>`

> **Modelo base (`specs/projeto/decisoes.md`):** registre aqui decisões técnicas e de negócio relevantes (estilo ADR), mantendo histórico cronológico.

## ADR-001 — Adoção da estrutura `specs/` e protocolo `Planejar -> Aprovar -> Executar`
- **Data:** `<DD/MM/YYYY>`
- **Status:** Aceita
- **Contexto:** Garantir continuidade entre sessões e entre múltiplos agentes (Claude e Gemini), mantendo especificações, fila de tarefas e auditoria mensal versionadas em arquivos.
- **Decisão:** Adotar a skill `Belov_skill_specs-gestao-tarefas` com fonte única de especificações em `specs/projeto/`, fila cronológica em `specs/tarefas/pendentes/` e auditoria mensal em `specs/tarefas/registros/YYYY-MM.html`.
- **Consequências:** Toda alteração no projeto passa por planejamento, aprovação explícita (`Posso executar?`) e registro mensal de auditoria.
