# Registro de Decisões — `Belov_TranscriptionVid`

> Registre aqui decisões técnicas e de negócio relevantes (estilo ADR), mantendo histórico cronológico.

## ADR-001 — Adoção da estrutura `specs/` e protocolo `Planejar -> Aprovar -> Executar`
- **Data:** `27/12/2026`
- **Status:** Aceita
- **Contexto:** Garantir continuidade entre sessões e entre múltiplos agentes (Claude e Gemini), mantendo especificações, fila de tarefas e auditoria em HTML versionadas em arquivos.
- **Decisão:** Adotar a skill `Belov_skill_specs-gestao-tarefas` com fonte única de especificações em `specs/projeto/`, fila cronológica em `specs/tarefas/pendentes/` e auditoria em `specs/tarefas/registros/`.
- **Consequências:** Toda alteração no projeto passa por planejamento, aprovação explícita (`Posso executar?`) e registro de auditoria.
