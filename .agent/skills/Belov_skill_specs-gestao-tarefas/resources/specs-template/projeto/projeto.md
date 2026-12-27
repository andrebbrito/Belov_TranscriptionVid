# Projeto — `<Nome do Projeto>`

> **Modelo base (`specs/projeto/projeto.md`):** substitua os marcadores `<...>` pelas informações reais do projeto. Nunca registre segredos, credenciais ou dados sensíveis neste arquivo.

## 1. Visão Geral
- **Nome:** `<Nome do Projeto>`
- **Objetivo:** `<Descreva em 2–4 linhas o propósito do sistema e o problema que ele resolve>`
- **Stack principal:** `<Linguagem, framework, banco de dados, mensageria, etc.>`

## 2. Estrutura de Pastas
```text
<raiz-do-projeto>/
├── AGENTS.md           # Instruções gerais do projeto para agentes (fonte única)
├── CLAUDE.md           # Ponteiro Claude Code -> AGENTS.md
├── GEMINI.md           # Ponteiro Gemini / Antigravity -> AGENTS.md
├── .agent/skills/      # Skills do projeto (fonte única)
├── .claude/skills/     # Ponteiros de descoberta de skills para Claude Code
├── specs/
│   ├── projeto/        # Especificação viva do sistema
│   └── tarefas/        # Fila de tarefas e registros mensais em HTML
└── <src/>              # Código-fonte da aplicação
```

## 3. Índice de Documentos em `specs/projeto/`
- [`projeto.md`](projeto.md) — Identidade, visão geral, arquitetura e estrutura de pastas.
- [`contratos.md`](contratos.md) — Contratos públicos (APIs, schemas, eventos, integrações).
- [`ambientes.md`](ambientes.md) — Ambientes, variáveis esperadas e dependências (sem segredos).
- [`decisoes.md`](decisoes.md) — Registro histórico de decisões técnicas e de negócio (ADRs).

## 4. Comandos Principais
- **Executar localmente:** `<comando>`
- **Testes:** `<comando>`
- **Lint / Formatação:** `<comando>`
- **Build:** `<comando>`
