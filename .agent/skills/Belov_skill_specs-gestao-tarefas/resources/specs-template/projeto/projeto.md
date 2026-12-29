# Projeto — `<Nome do Projeto>`

> **Modelo base (`specs/projeto/projeto.md`):** substitua os marcadores `<...>` pelas informações reais do projeto. Nunca registre segredos, credenciais ou dados sensíveis neste arquivo.

## 1. Visão Geral
- **Nome:** `<Nome do Projeto>`
- **Objetivo:** `<Descreva em 2–4 linhas o propósito do sistema e o problema que ele resolve>`
- **Stack principal:** `<Linguagem, framework, banco de dados, mensageria, etc.>`

## 2. Estrutura de Pastas
```text
<raiz-do-projeto>/      # Harness criado pela Belov Engenharia (padronização para Gemini e Claude)
├── AGENTS.md           # Instruções gerais do projeto para agentes (fonte única — obrigatório)
├── CLAUDE.md           # Ponteiro Claude Code -> AGENTS.md (obrigatório)
├── GEMINI.md           # Ponteiro Gemini / Antigravity -> AGENTS.md (obrigatório)
├── .agent/skills/      # Skills do projeto (fonte única)
├── .claude/skills/     # Ponteiros de descoberta de skills para Claude Code
├── img/
│   ├── logobelov.png        # Logo principal (títulos de logs, relatórios, páginas principais, cabeçalhos e rodapés)
│   └── logobelov_reduz.png  # Logo reduzida (sempre que usar o logo da Belov de forma mais reduzida)
├── specs/
│   ├── projeto/        # Especificação viva do sistema
│   └── tarefas/        # Fila de tarefas e registros mensais em HTML (YYYY-MM)
└── App/                # Todo produto/entregável gerado pela IA (100% independente do Harness)
```

> **Regra de isolamento:** tudo o que for gerado pela IA (aplicações, rotinas, planilhas, documentos, configurações e assets do produto) deve ficar dentro de `App/`, de forma autocontida e independente do Harness — replicando dentro de `App/` mesmo arquivos em comum com o Harness (ex.: `logobelov.png`, `logobelov_reduz.png`, `.gitignore`, `README.md`). Ao replicar as logos Belov para a pasta `img/` dentro de `App/`, manter a mesma regra de uso: `logobelov.png` para títulos de logs, relatórios, páginas principais, cabeçalhos e rodapés, e `logobelov_reduz.png` para uso mais reduzido.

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
